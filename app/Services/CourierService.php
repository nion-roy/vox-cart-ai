<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class CourierService
{
    public function __construct(
        private readonly OrderService $orderService,
        private readonly AuditService $audit,
    ) {}

    /**
     * Dispatch parcel to configured courier API (Steadfast / Pathao / RedX) when credentials exist,
     * falling back to local shipment assignment when API credentials are not configured.
     *
     * @return array{courier_name: string, tracking_number: string, api_dispatched: bool, message: string}
     */
    public function dispatchParcel(Order $order, string $courierName, ?string $customTracking = null): array
    {
        $tracking = trim((string) $customTracking);
        $slug = strtolower(trim($courierName));
        $shippingAddr = $order->addresses()->first();

        if ($slug === 'steadfast' && config('courier.steadfast.api_key') && config('courier.steadfast.secret_key')) {
            try {
                $baseUrl = rtrim((string) config('courier.steadfast.base_url'), '/');
                $response = Http::withHeaders([
                    'Api-Key' => (string) config('courier.steadfast.api_key'),
                    'Secret-Key' => (string) config('courier.steadfast.secret_key'),
                    'Content-Type' => 'application/json',
                ])
                    ->timeout(12)
                    ->post("{$baseUrl}/create_order", [
                        'invoice' => $order->order_number,
                        'recipient_name' => $order->customer_name,
                        'recipient_phone' => $order->customer_phone,
                        'recipient_address' => trim(($shippingAddr?->address_line_1 ?? '').', '.($shippingAddr?->city ?? 'Bangladesh'), ', '),
                        'cod_amount' => $order->payment_method === 'cod' && $order->payment_status !== 'paid'
                            ? (float) $order->grand_total
                            : 0,
                        'note' => $order->notes ?? '',
                    ]);

                if ($response->successful()) {
                    $data = $response->json('consignment') ?? [];
                    $apiTracking = (string) ($data['tracking_code'] ?? $data['consignment_id'] ?? '');

                    return [
                        'courier_name' => $courierName,
                        'tracking_number' => $apiTracking !== '' ? $apiTracking : ($tracking !== '' ? $tracking : 'TRK-'.$order->order_number),
                        'api_dispatched' => true,
                        'message' => 'Dispatched to Steadfast API.',
                    ];
                }
            } catch (Throwable $e) {
                Log::warning('Steadfast dispatch failed, using local tracking', ['error' => $e->getMessage()]);
            }
        }

        if ($slug === 'redx' && config('courier.redx.api_token')) {
            try {
                $baseUrl = rtrim((string) config('courier.redx.base_url'), '/');
                $response = Http::withToken((string) config('courier.redx.api_token'))
                    ->timeout(12)
                    ->post("{$baseUrl}/parcel", [
                        'customer_name' => $order->customer_name,
                        'customer_phone' => $order->customer_phone,
                        'delivery_area' => $shippingAddr?->city ?? 'Dhaka',
                        'customer_address' => $shippingAddr?->address_line_1 ?? 'Dhaka',
                        'merchant_invoice_id' => $order->order_number,
                        'cash_collection_amount' => $order->payment_method === 'cod' && $order->payment_status !== 'paid'
                            ? (float) $order->grand_total
                            : 0,
                    ]);

                if ($response->successful()) {
                    $apiTracking = (string) ($response->json('tracking_id') ?? '');

                    return [
                        'courier_name' => $courierName,
                        'tracking_number' => $apiTracking !== '' ? $apiTracking : ($tracking !== '' ? $tracking : 'TRK-'.$order->order_number),
                        'api_dispatched' => true,
                        'message' => 'Dispatched to RedX API.',
                    ];
                }
            } catch (Throwable $e) {
                Log::warning('RedX dispatch failed, using local tracking', ['error' => $e->getMessage()]);
            }
        }

        return [
            'courier_name' => $courierName,
            'tracking_number' => $tracking !== '' ? $tracking : 'TRK-'.$order->order_number,
            'api_dispatched' => false,
            'message' => 'Assigned locally.',
        ];
    }

    /**
     * Pull latest status from courier API if configured.
     *
     * @throws Throwable
     */
    public function syncStatusFromCourier(Order $order, ?User $actor = null): ?string
    {
        $shipment = $order->shipment;
        if (! $shipment || ! $shipment->tracking_number) {
            return null;
        }

        $slug = strtolower($shipment->courier_name);
        $externalStatus = null;

        if ($slug === 'steadfast' && config('courier.steadfast.api_key') && config('courier.steadfast.secret_key')) {
            $baseUrl = rtrim((string) config('courier.steadfast.base_url'), '/');
            $response = Http::withHeaders([
                'Api-Key' => (string) config('courier.steadfast.api_key'),
                'Secret-Key' => (string) config('courier.steadfast.secret_key'),
            ])
                ->timeout(10)
                ->get("{$baseUrl}/status_by_invoice/{$order->order_number}");

            if ($response->successful()) {
                $externalStatus = (string) ($response->json('delivery_status') ?? '');
            }
        } elseif ($slug === 'redx' && config('courier.redx.api_token')) {
            $baseUrl = rtrim((string) config('courier.redx.base_url'), '/');
            $response = Http::withToken((string) config('courier.redx.api_token'))
                ->timeout(10)
                ->get("{$baseUrl}/parcel/info/{$shipment->tracking_number}");

            if ($response->successful()) {
                $externalStatus = (string) ($response->json('parcel.status') ?? '');
            }
        }

        if ($externalStatus === null || $externalStatus === '') {
            return null;
        }

        $this->applyExternalStatus($order, $shipment, $externalStatus, $shipment->courier_name, $actor);

        return $externalStatus;
    }

    /**
     * Handle inbound webhook from Steadfast / Pathao / RedX and sync our order + shipment status.
     *
     * @param  array<string, mixed>  $payload
     *
     * @throws Throwable
     */
    public function handleWebhook(string $provider, array $payload, Request $request): bool
    {
        $configuredSecret = config("courier.{$provider}.webhook_secret");
        if ($configuredSecret) {
            $provided = $request->header('X-Courier-Secret')
                ?? $request->header('X-Pathao-Signature')
                ?? $request->bearerToken();

            if (! is_string($provided) || ! hash_equals((string) $configuredSecret, $provided)) {
                abort(403, 'Invalid courier webhook signature.');
            }
        }

        $invoice = (string) ($payload['invoice'] ?? $payload['merchant_order_id'] ?? $payload['merchant_invoice_id'] ?? '');
        $tracking = (string) ($payload['tracking_code'] ?? $payload['consignment_id'] ?? $payload['tracking_id'] ?? '');
        $externalStatus = (string) ($payload['status'] ?? $payload['delivery_status'] ?? $payload['event'] ?? '');

        if ($externalStatus === '') {
            return false;
        }

        $shipment = $tracking !== ''
            ? Shipment::query()->where('tracking_number', $tracking)->first()
            : null;

        $order = $shipment?->order
            ?? ($invoice !== '' ? Order::query()->where('order_number', $invoice)->first() : null);

        if (! $order) {
            return false;
        }

        if (! $shipment) {
            $shipment = $order->shipment()->first();
        }

        $this->applyExternalStatus($order, $shipment, $externalStatus, ucfirst($provider));

        return true;
    }

    /**
     * Map courier status strings to VoxCart Order & Shipment statuses inside a transaction.
     *
     * @throws Throwable
     */
    public function applyExternalStatus(
        Order $order,
        ?Shipment $shipment,
        string $externalStatus,
        string $courierName,
        ?User $actor = null,
    ): void {
        $normalized = strtolower(str_replace(['-', ' '], '_', trim($externalStatus)));

        $mappedOrderStatus = match ($normalized) {
            'delivered', 'partial_delivered', 'delivered_approval_pending' => 'delivered',
            'in_transit', 'picked_up', 'pickup_requested', 'assigned_for_delivery', 'ready_for_delivery' => 'out_for_delivery',
            'in_review', 'pending', 'pickup_pending' => 'shipped',
            'returned', 'return_in_transit' => 'returned',
            'cancelled', 'pickup_cancelled' => 'cancelled',
            default => null,
        };

        DB::beginTransaction();

        try {
            if ($shipment) {
                $shipmentUpdates = ['status' => $normalized];
                if ($mappedOrderStatus === 'delivered' && ! $shipment->delivered_at) {
                    $shipmentUpdates['delivered_at'] = now();
                }
                $shipment->update($shipmentUpdates);
            }

            if ($mappedOrderStatus && $order->status !== $mappedOrderStatus) {
                if ($order->canTransitionTo($mappedOrderStatus)) {
                    $this->orderService->transitionStatus(
                        $order,
                        $mappedOrderStatus,
                        $actor,
                        "Synced from {$courierName}: {$externalStatus}",
                    );
                } elseif ($mappedOrderStatus === 'delivered' && $order->canTransitionTo('shipped')) {
                    $this->orderService->transitionStatus($order, 'shipped', $actor, "Synced from {$courierName}");
                    $order->refresh();
                    if ($order->canTransitionTo('delivered')) {
                        $this->orderService->transitionStatus($order, 'delivered', $actor, "Synced from {$courierName}: {$externalStatus}");
                    }
                }
            }

            $this->audit->log(
                'order.courier_status_synced',
                $actor,
                $order,
                null,
                ['courier' => $courierName, 'external_status' => $externalStatus, 'mapped_status' => $mappedOrderStatus],
            );

            AdminNotification::query()->create([
                'type' => 'order',
                'title' => "Courier Update #{$order->order_number}",
                'message' => "{$courierName} updated status to {$externalStatus}.",
                'payload' => ['order_id' => $order->id, 'external_status' => $externalStatus],
                'link' => '/admin/orders',
            ]);

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
