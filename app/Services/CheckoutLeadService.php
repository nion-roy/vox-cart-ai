<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\CheckoutLead;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class CheckoutLeadService
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly AuditService $audit,
    ) {}

    /**
     * Capture or update an incomplete checkout lead when a customer enters their phone number.
     *
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function captureLead(?User $user, ?string $guestToken, array $data): ?CheckoutLead
    {
        $phone = trim((string) ($data['customer_phone'] ?? ''));
        if ($phone === '' || strlen(preg_replace('/\D+/', '', $phone) ?? '') < 10) {
            return null;
        }

        $cart = $this->cartService->resolveCart($user, $guestToken);
        if ($cart->items->isEmpty()) {
            return null;
        }

        $cartItemsSnapshot = $cart->items->map(fn ($item) => [
            'product_id' => $item->product_id,
            'product_variant_id' => $item->product_variant_id,
            'name' => $item->product?->name ?? 'Product',
            'sku' => $item->variant?->sku ?? $item->product?->sku ?? '',
            'variant_name' => $item->variant?->name,
            'quantity' => (int) $item->quantity,
            'unit_price' => (float) $item->unit_price,
            'line_total' => (float) $item->line_total,
        ])->values()->all();

        $itemsSummary = collect($cartItemsSnapshot)
            ->map(fn ($i) => "{$i['name']} × {$i['quantity']}")
            ->implode(', ');

        DB::beginTransaction();

        try {
            $existing = CheckoutLead::query()
                ->incomplete()
                ->where('customer_phone', $phone)
                ->when($user, fn ($q) => $q->where('user_id', $user->id))
                ->when(! $user && $guestToken, fn ($q) => $q->where('guest_token', $guestToken))
                ->latest('id')
                ->first();

            $isNewLead = $existing === null;

            $leadData = [
                'user_id' => $user?->id,
                'guest_token' => $user ? null : $guestToken,
                'customer_name' => ! empty($data['customer_name']) ? trim((string) $data['customer_name']) : $existing?->customer_name,
                'customer_phone' => $phone,
                'customer_email' => ! empty($data['customer_email']) ? trim((string) $data['customer_email']) : $existing?->customer_email,
                'address_line_1' => ! empty($data['address_line_1']) ? trim((string) $data['address_line_1']) : $existing?->address_line_1,
                'district' => ! empty($data['district']) ? trim((string) $data['district']) : $existing?->district,
                'city' => ! empty($data['city']) ? trim((string) $data['city']) : $existing?->city,
                'cart_items' => $cartItemsSnapshot,
                'cart_total' => (float) $cart->grand_total,
                'status' => 'incomplete',
                'last_activity_at' => now(),
            ];

            if ($existing) {
                $existing->update($leadData);
                $lead = $existing;
            } else {
                $lead = CheckoutLead::query()->create($leadData);
            }

            if ($isNewLead) {
                $displayName = $lead->customer_name ?: 'Guest Customer';
                $totalFormatted = number_format((float) $lead->cart_total, 0);

                AdminNotification::query()->create([
                    'type' => 'incomplete_lead',
                    'title' => "Incomplete Checkout Lead: {$phone}",
                    'message' => "{$displayName} ({$phone}) started checkout for {$itemsSummary} (৳{$totalFormatted}).",
                    'payload' => [
                        'lead_id' => $lead->id,
                        'phone' => $phone,
                        'products' => $cartItemsSnapshot,
                    ],
                    'link' => '/admin/leads',
                ]);
            }

            DB::commit();

            return $lead;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Mark matching incomplete leads as converted and emit an order notification.
     */
    public function handleOrderPlaced(Order $order, ?User $user, ?string $guestToken): void
    {
        $digits = preg_replace('/\D+/', '', (string) $order->customer_phone) ?? '';
        $phoneSuffix = strlen($digits) >= 10 ? substr($digits, -10) : '';

        CheckoutLead::query()
            ->whereIn('status', ['incomplete', 'contacted'])
            ->where(function ($q) use ($order, $user, $guestToken, $phoneSuffix): void {
                $q->where('customer_phone', $order->customer_phone);
                if ($phoneSuffix !== '') {
                    $q->orWhere('customer_phone', 'like', "%{$phoneSuffix}");
                }
                if ($user) {
                    $q->orWhere('user_id', $user->id);
                } elseif ($guestToken) {
                    $q->orWhere('guest_token', $guestToken);
                }
            })
            ->update([
                'status' => 'converted',
                'converted_order_id' => $order->id,
                'last_activity_at' => now(),
            ]);

        AdminNotification::query()
            ->where('type', 'incomplete_lead')
            ->unread()
            ->where(function ($q) use ($order, $phoneSuffix): void {
                $q->where('title', 'like', "%{$order->customer_phone}%")
                    ->orWhere('message', 'like', "%{$order->customer_phone}%");
                if ($phoneSuffix !== '') {
                    $q->orWhere('title', 'like', "%{$phoneSuffix}%")
                        ->orWhere('message', 'like', "%{$phoneSuffix}%");
                }
            })
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        $totalFormatted = number_format((float) $order->grand_total, 0);

        AdminNotification::query()->create([
            'type' => 'order',
            'title' => "New Order #{$order->order_number}",
            'message' => "{$order->customer_name} ({$order->customer_phone}) placed a {$order->payment_method} order for ৳{$totalFormatted}.",
            'payload' => [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'phone' => $order->customer_phone,
            ],
            'link' => '/admin/orders',
        ]);
    }

    /**
     * Convert an incomplete checkout lead into an actual Order.
     *
     * @throws Throwable
     */
    public function convertToOrder(CheckoutLead $lead, ?User $actor = null, string $targetStatus = 'confirmed'): Order
    {
        if ($lead->converted_order_id && $lead->convertedOrder) {
            return $lead->convertedOrder;
        }

        DB::beginTransaction();

        try {
            $cartItems = is_array($lead->cart_items) ? $lead->cart_items : [];
            $subtotal = 0.0;
            $itemsPayload = [];

            foreach ($cartItems as $row) {
                $qty = max(1, (int) ($row['quantity'] ?? 1));
                $unitPrice = round((float) ($row['unit_price'] ?? 0), 2);
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;

                $productId = ! empty($row['product_id']) ? (int) $row['product_id'] : null;
                $variantId = ! empty($row['product_variant_id']) ? (int) $row['product_variant_id'] : null;
                $sku = isset($row['sku']) && trim((string) $row['sku']) !== '' ? trim((string) $row['sku']) : '';
                if ($sku === '' && $variantId) {
                    $sku = (string) (ProductVariant::query()->select(['id', 'sku'])->find($variantId)?->sku ?? '');
                }
                if ($sku === '' && $productId) {
                    $sku = (string) (Product::query()->select(['id', 'sku'])->find($productId)?->sku ?? '');
                }
                if ($sku === '') {
                    $sku = 'SKU-'.($productId ?? 'LEAD');
                }

                $itemsPayload[] = [
                    'product_id' => $productId,
                    'product_variant_id' => $variantId,
                    'product_name' => trim((string) ($row['name'] ?? 'Product')),
                    'sku' => $sku,
                    'variant_name' => $row['variant_name'] ?? null,
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                    'line_total' => $lineTotal,
                ];
            }

            if ($subtotal <= 0 && (float) $lead->cart_total > 0) {
                $subtotal = (float) $lead->cart_total;
            }

            $orderNumber = 'VX-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));

            $order = Order::query()->create([
                'order_number' => $orderNumber,
                'user_id' => $lead->user_id,
                'guest_token' => $lead->guest_token,
                'customer_name' => $lead->customer_name ?: 'Guest Customer',
                'customer_email' => $lead->customer_email,
                'customer_phone' => $lead->customer_phone,
                'status' => $targetStatus,
                'payment_status' => 'unpaid',
                'payment_method' => 'cod',
                'subtotal' => round($subtotal, 2),
                'discount_amount' => 0,
                'shipping_charge' => 0,
                'tax_amount' => 0,
                'grand_total' => round($subtotal, 2),
                'notes' => 'Converted from Incomplete Checkout Lead #'.$lead->id,
                'confirmed_at' => $targetStatus === 'confirmed' ? now() : null,
            ]);

            foreach ($itemsPayload as $itemRow) {
                $itemRow['order_id'] = $order->id;
                OrderItem::query()->create($itemRow);
            }

            OrderAddress::query()->create([
                'order_id' => $order->id,
                'type' => 'shipping',
                'recipient_name' => $order->customer_name,
                'phone' => $order->customer_phone,
                'address_line_1' => $lead->address_line_1 ?: 'To be confirmed over phone',
                'city' => $lead->city ?: 'Dhaka',
                'district' => $lead->district,
                'country' => 'Bangladesh',
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'changed_by' => $actor?->id,
                'from_status' => 'incomplete',
                'to_status' => $targetStatus,
                'note' => 'Converted from Marketing Lead #'.$lead->id,
            ]);

            $lead->update([
                'status' => 'converted',
                'converted_order_id' => $order->id,
                'last_activity_at' => now(),
            ]);

            AdminNotification::query()
                ->where('type', 'incomplete_lead')
                ->unread()
                ->where(function ($q) use ($lead): void {
                    $q->where('title', 'like', "%{$lead->customer_phone}%")
                        ->orWhere('message', 'like', "%{$lead->customer_phone}%");
                })
                ->update([
                    'is_read' => true,
                    'read_at' => now(),
                ]);

            $this->audit->log(
                'lead.converted_to_order',
                $actor,
                $lead,
                ['status' => 'incomplete'],
                [
                    'status' => 'converted',
                    'order_id' => $order->id,
                    'order_number' => $order->order_number,
                    'phone' => $lead->customer_phone,
                ],
            );

            DB::commit();

            return $order;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Bulk convert selected leads to orders.
     *
     * @param  list<int>  $leadIds
     *
     * @throws Throwable
     */
    public function bulkConvert(array $leadIds, ?User $actor = null): int
    {
        $leads = CheckoutLead::query()
            ->whereIn('id', $leadIds)
            ->whereNull('converted_order_id')
            ->get();

        $convertedCount = 0;
        foreach ($leads as $lead) {
            $this->convertToOrder($lead, $actor);
            $convertedCount++;
        }

        return $convertedCount;
    }

    /**
     * Bulk update lead statuses.
     *
     * @param  list<int>  $leadIds
     */
    public function bulkUpdateStatus(array $leadIds, string $status, ?User $actor = null): int
    {
        $updated = CheckoutLead::query()
            ->whereIn('id', $leadIds)
            ->update([
                'status' => $status,
                'last_activity_at' => now(),
            ]);

        $this->audit->log(
            'lead.bulk_status_updated',
            $actor,
            null,
            null,
            ['lead_ids' => $leadIds, 'status' => $status, 'count' => $updated],
        );

        return $updated;
    }
}
