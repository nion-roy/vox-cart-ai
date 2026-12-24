<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class OrderService
{
    public function __construct(
        private readonly InventoryService $inventoryService,
        private readonly AuditService $audit,
    ) {}

    public function listForUser(User $user, int $perPage = 10): LengthAwarePaginator
    {
        return Order::query()
            ->select([
                'id',
                'user_id',
                'order_number',
                'customer_name',
                'status',
                'payment_status',
                'payment_method',
                'subtotal',
                'discount_amount',
                'shipping_charge',
                'tax_amount',
                'grand_total',
                'created_at',
            ])
            ->where('user_id', $user->id)
            ->with([
                'items:id,order_id,product_name,variant_name,unit_price,quantity,line_total',
                'shipment:shipments.id,shipments.order_id,shipments.courier_name,shipments.tracking_number,shipments.status,shipments.shipped_at,shipments.delivered_at',
            ])
            ->latest('id')
            ->paginate($perPage);
    }

    public function findForUser(User $user, string $orderNumber): ?Order
    {
        return Order::query()
            ->select([
                'id',
                'user_id',
                'order_number',
                'customer_name',
                'customer_email',
                'customer_phone',
                'status',
                'payment_status',
                'payment_method',
                'subtotal',
                'discount_amount',
                'shipping_charge',
                'tax_amount',
                'grand_total',
                'created_at',
            ])
            ->where('user_id', $user->id)
            ->where('order_number', $orderNumber)
            ->with([
                'items:id,order_id,product_name,sku,variant_name,unit_price,quantity,line_total',
                'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
                'statusHistories:id,order_id,from_status,to_status,note,created_at',
                'shipment:shipments.id,shipments.order_id,shipments.courier_name,shipments.tracking_number,shipments.status,shipments.shipped_at,shipments.delivered_at',
            ])
            ->first();
    }

    /**
     * Transition order status safely using Order::VALID_TRANSITIONS.
     *
     * @throws Throwable
     */
    public function transitionStatus(Order $order, string $targetStatus, ?User $actor = null, ?string $note = null): Order
    {
        if (! $order->canTransitionTo($targetStatus)) {
            throw ValidationException::withMessages([
                'status' => "Cannot transition order from {$order->status} to {$targetStatus}.",
            ]);
        }

        DB::beginTransaction();

        try {
            $previousStatus = $order->status;
            $updates = ['status' => $targetStatus];

            if ($targetStatus === 'confirmed' && ! $order->confirmed_at) {
                $updates['confirmed_at'] = now();
            }

            if ($targetStatus === 'cancelled') {
                $updates['cancelled_at'] = now();
                $updates['cancellation_reason'] = $note;

                foreach ($order->items as $item) {
                    if ($item->product_id) {
                        $this->inventoryService->restoreForOrder(
                            $item->product_id,
                            $item->product_variant_id,
                            $item->quantity,
                            $order->id,
                            $actor,
                        );
                    }
                }
            }

            $order->update($updates);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'changed_by' => $actor?->id,
                'from_status' => $previousStatus,
                'to_status' => $targetStatus,
                'note' => $note,
            ]);

            $this->audit->log(
                'order.status_updated',
                $actor,
                $order,
                ['status' => $previousStatus],
                ['status' => $targetStatus, 'note' => $note],
            );

            DB::commit();

            return $order->fresh(['items', 'addresses', 'statusHistories', 'shipment']);
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Update customer details, shipping address, and line items for an order from Admin.
     *
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateOrderFromAdmin(Order $order, array $data, ?User $actor = null): Order
    {
        DB::beginTransaction();

        try {
            $before = [
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'grand_total' => (float) $order->grand_total,
                'items_count' => $order->items()->count(),
            ];

            $subtotal = 0.0;
            $itemsPayload = [];

            foreach ($data['items'] as $row) {
                $productId = ! empty($row['product_id']) ? (int) $row['product_id'] : null;
                $variantId = ! empty($row['product_variant_id']) ? (int) $row['product_variant_id'] : null;

                $resolvedSku = isset($row['sku']) && trim((string) $row['sku']) !== ''
                    ? trim((string) $row['sku'])
                    : '';

                $unitPrice = round((float) $row['unit_price'], 2);
                if ($variantId) {
                    $variant = ProductVariant::query()->select(['id', 'sku', 'price', 'sale_price'])->find($variantId);
                    if ($variant) {
                        $unitPrice = round((float) ($variant->sale_price !== null && (float) $variant->sale_price > 0 ? $variant->sale_price : $variant->price), 2);
                        if ($resolvedSku === '' && $variant->sku) {
                            $resolvedSku = $variant->sku;
                        }
                    }
                }
                if ($productId) {
                    $product = Product::query()->select(['id', 'sku', 'price', 'sale_price'])->find($productId);
                    if ($product) {
                        if (! $variantId) {
                            $unitPrice = round((float) ($product->sale_price !== null && (float) $product->sale_price > 0 ? $product->sale_price : $product->price), 2);
                        }
                        if ($resolvedSku === '' && $product->sku) {
                            $resolvedSku = $product->sku;
                        }
                    }
                }

                if ($resolvedSku === '') {
                    $resolvedSku = 'SKU-'.($productId ?? 'ITEM');
                }

                $quantity = max(1, (int) $row['quantity']);
                $lineTotal = round($unitPrice * $quantity, 2);
                $subtotal += $lineTotal;

                $itemsPayload[] = [
                    'order_id' => $order->id,
                    'product_id' => $productId,
                    'product_variant_id' => $variantId,
                    'product_name' => trim((string) $row['product_name']),
                    'sku' => $resolvedSku,
                    'variant_name' => isset($row['variant_name']) && trim((string) $row['variant_name']) !== '' ? trim((string) $row['variant_name']) : null,
                    'unit_price' => $unitPrice,
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                ];
            }

            $order->items()->delete();
            foreach ($itemsPayload as $itemRow) {
                OrderItem::query()->create($itemRow);
            }

            $discountAmount = round((float) ($data['discount_amount'] ?? 0), 2);
            $shippingCharge = round((float) ($data['shipping_charge'] ?? 0), 2);
            $taxAmount = round((float) ($order->tax_amount ?? 0), 2);
            $grandTotal = max(0, round($subtotal - $discountAmount + $shippingCharge + $taxAmount, 2));

            $order->update([
                'customer_name' => trim((string) $data['customer_name']),
                'customer_phone' => trim((string) $data['customer_phone']),
                'customer_email' => ! empty($data['customer_email']) ? trim((string) $data['customer_email']) : null,
                'status' => ! empty($data['status']) ? (string) $data['status'] : $order->status,
                'follow_up_at' => ! empty($data['follow_up_at']) ? (string) $data['follow_up_at'] : null,
                'payment_method' => (string) $data['payment_method'],
                'subtotal' => round($subtotal, 2),
                'discount_amount' => $discountAmount,
                'shipping_charge' => $shippingCharge,
                'grand_total' => $grandTotal,
                'notes' => isset($data['notes']) && trim((string) $data['notes']) !== '' ? trim((string) $data['notes']) : null,
            ]);

            $addr = $data['shipping_address'];
            OrderAddress::query()->updateOrCreate(
                ['order_id' => $order->id, 'type' => 'shipping'],
                [
                    'recipient_name' => trim((string) $data['customer_name']),
                    'phone' => trim((string) $data['customer_phone']),
                    'address_line_1' => trim((string) $addr['address_line_1']),
                    'area' => isset($addr['area']) && trim((string) $addr['area']) !== '' ? trim((string) $addr['area']) : null,
                    'city' => trim((string) $addr['city']),
                    'district' => isset($addr['district']) && trim((string) $addr['district']) !== '' ? trim((string) $addr['district']) : null,
                    'country' => 'Bangladesh',
                ]
            );

            $this->audit->log(
                'order.edited',
                $actor,
                $order,
                $before,
                [
                    'customer_name' => $order->customer_name,
                    'customer_phone' => $order->customer_phone,
                    'grand_total' => $grandTotal,
                    'items_count' => count($itemsPayload),
                ],
            );

            DB::commit();

            return $order->fresh(['items', 'addresses', 'shipment']);
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function loadOrderDetails(Order $order): Order
    {
        return $order->loadMissing([
            'items:id,order_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'statusHistories:id,order_id,from_status,to_status,note,created_at',
            'shipment',
        ]);
    }

    public function loadOrderInvoice(Order $order): Order
    {
        return $order->loadMissing([
            'items:id,order_id,product_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'items.product:id,slug',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'shipment',
        ]);
    }

    public function authorizeAndLoadThankYouOrder(Order $order, ?User $user, ?string $guestToken): Order
    {
        if ($order->user_id !== null) {
            abort_unless($user && ($user->id === $order->user_id || $user->isAdmin()), 403);
        } else {
            abort_unless($guestToken && $order->guest_token === $guestToken, 403);
        }

        return $order->loadMissing([
            'items:id,order_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'shipment',
        ]);
    }

    public function trackByOrderNumberAndPhone(string $orderNumber, string $phone): ?Order
    {
        $normalizedOrderNumber = strtoupper(trim($orderNumber));
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        if ($normalizedOrderNumber === '' || strlen($digits) < 8) {
            return null;
        }

        $suffix = strlen($digits) >= 10 ? substr($digits, -10) : $digits;

        return Order::query()
            ->select([
                'id',
                'order_number',
                'customer_name',
                'customer_phone',
                'status',
                'payment_status',
                'payment_method',
                'subtotal',
                'discount_amount',
                'shipping_charge',
                'grand_total',
                'created_at',
            ])
            ->where('order_number', $normalizedOrderNumber)
            ->where(function ($q) use ($phone, $suffix): void {
                $q->where('customer_phone', trim($phone))
                    ->orWhere('customer_phone', 'like', "%{$suffix}");
            })
            ->with([
                'items:id,order_id,product_name,variant_name,unit_price,quantity,line_total',
                'shipment',
                'statusHistories:id,order_id,from_status,to_status,note,created_at',
            ])
            ->first();
    }
}
