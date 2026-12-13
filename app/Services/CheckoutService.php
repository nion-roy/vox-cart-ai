<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CouponUsage;
use App\Models\Order;
use App\Models\OrderAddress;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\ShippingMethod;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class CheckoutService
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly InventoryService $inventoryService,
        private readonly CouponService $couponService,
        private readonly CheckoutLeadService $leadService,
        private readonly AuditService $audit,
    ) {}

    /**
     * Place an order inside a single database transaction with idempotency and row-level inventory locking.
     *
     * @param  array<string, mixed>  $payload
     *
     * @throws Throwable
     */
    public function placeOrder(?User $user, ?string $guestToken, array $payload): Order
    {
        $idempotencyKey = $payload['idempotency_key'] ?? null;
        if ($idempotencyKey) {
            $existing = Order::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing->load(['items', 'addresses', 'statusHistories', 'shipment']);
            }
        }

        DB::beginTransaction();

        try {
            $cart = $this->cartService->resolveCart($user, $guestToken);
            if ($cart->items->isEmpty()) {
                throw ValidationException::withMessages(['cart' => 'Your cart is empty.']);
            }

            $cart = $this->cartService->recalculate($cart, $user);

            $shippingMethod = isset($payload['shipping_method_id'])
                ? ShippingMethod::query()->active()->find($payload['shipping_method_id'])
                : ShippingMethod::query()->active()->first();

            $shippingCharge = $shippingMethod ? (float) $shippingMethod->charge : 60.00;
            $subtotal = (float) $cart->subtotal;
            $discount = 0.0;
            $couponId = $cart->coupon_id;
            $couponCode = $cart->coupon?->code;

            if ($couponId && $couponCode) {
                $couponResult = $this->couponService->validateAndCalculate($couponCode, $subtotal, $user);
                $discount = $couponResult['discount'];
            }

            $taxRate = (float) config('voxcart.tax_rate', 0);
            $taxAmount = round(max(0, ($subtotal - $discount) * $taxRate), 2);
            $grandTotal = round(max(0, $subtotal - $discount + $shippingCharge + $taxAmount), 2);

            $order = Order::query()->create([
                'order_number' => 'VX-'.now()->format('Ymd').'-'.strtoupper(Str::random(6)),
                'idempotency_key' => $idempotencyKey,
                'user_id' => $user?->id,
                'guest_token' => $user ? null : $guestToken,
                'customer_name' => $payload['customer_name'],
                'customer_email' => $payload['customer_email'] ?? null,
                'customer_phone' => $payload['customer_phone'],
                'status' => 'pending',
                'payment_status' => 'pending',
                'payment_method' => $payload['payment_method'] ?? 'cod',
                'shipping_method_id' => $shippingMethod?->id,
                'coupon_id' => $couponId,
                'coupon_code' => $couponCode,
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'shipping_charge' => $shippingCharge,
                'tax_amount' => $taxAmount,
                'grand_total' => $grandTotal,
                'notes' => $payload['notes'] ?? null,
            ]);

            foreach ($cart->items as $item) {
                $this->inventoryService->deductForOrder(
                    $item->product_id,
                    $item->product_variant_id,
                    $item->quantity,
                    $order->id,
                    $user,
                );

                OrderItem::query()->create([
                    'order_id' => $order->id,
                    'product_id' => $item->product_id,
                    'product_variant_id' => $item->product_variant_id,
                    'product_name' => $item->product->name,
                    'sku' => $item->variant?->sku ?? $item->product->sku,
                    'variant_name' => $item->variant?->name,
                    'unit_price' => $item->unit_price,
                    'quantity' => $item->quantity,
                    'line_total' => $item->line_total,
                ]);
            }

            OrderAddress::query()->create([
                'order_id' => $order->id,
                'type' => 'shipping',
                'recipient_name' => $payload['shipping_address']['recipient_name'] ?? $payload['customer_name'],
                'phone' => $payload['shipping_address']['phone'] ?? $payload['customer_phone'],
                'address_line_1' => $payload['shipping_address']['address_line_1'],
                'address_line_2' => $payload['shipping_address']['address_line_2'] ?? null,
                'area' => $payload['shipping_address']['area'] ?? null,
                'city' => $payload['shipping_address']['city'],
                'district' => $payload['shipping_address']['district'] ?? null,
                'postal_code' => $payload['shipping_address']['postal_code'] ?? null,
                'country' => $payload['shipping_address']['country'] ?? 'Bangladesh',
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'changed_by' => $user?->id,
                'from_status' => null,
                'to_status' => 'pending',
                'note' => 'Order placed',
            ]);

            if ($couponId && $discount > 0) {
                CouponUsage::query()->create([
                    'coupon_id' => $couponId,
                    'user_id' => $user?->id,
                    'order_id' => $order->id,
                    'discount_amount' => $discount,
                ]);
                $cart->coupon()->increment('used_count');
            }

            $cart->items()->delete();
            $cart->update([
                'coupon_id' => null,
                'subtotal' => 0,
                'discount_amount' => 0,
                'tax_amount' => 0,
                'grand_total' => 0,
            ]);

            $this->leadService->handleOrderPlaced($order, $user, $guestToken);
            $this->audit->log('order.placed', $user, $order, null, [
                'order_number' => $order->order_number,
                'grand_total' => (float) $order->grand_total,
                'payment_method' => $order->payment_method,
            ]);

            DB::commit();

            return $order->load(['items', 'addresses', 'statusHistories', 'shipment']);
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
