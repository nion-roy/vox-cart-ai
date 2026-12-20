<?php

namespace App\Services;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\ShippingMethod;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class CartService
{
    public function __construct(
        private readonly InventoryService $inventory,
        private readonly CouponService $coupons,
    ) {}

    public function resolveCart(?User $user, ?string $guestToken): Cart
    {
        if ($user) {
            $cart = Cart::query()->firstOrCreate(['user_id' => $user->id]);

            if ($guestToken) {
                $this->mergeGuestCart($cart, $guestToken);
            }

            return $this->loadCartRelations($cart);
        }

        $cart = Cart::query()->firstOrCreate(['guest_token' => $guestToken ?: 'anonymous']);

        return $this->loadCartRelations($cart);
    }

    public function resolveGuestToken(Request $request): ?string
    {
        $cookieName = (string) config('voxcart.guest_cart_cookie', 'voxcart_guest_token');
        $raw = $request->cookie($cookieName) ?? $request->attributes->get($cookieName);

        if (! is_string($raw) || $raw === '') {
            return null;
        }

        // Normalize encrypted or oversized cookie values to a deterministic 64-char hash
        // so it always fits within varchar(80) guest_token columns across web & API routes.
        return strlen($raw) > 64 ? hash('sha256', $raw) : $raw;
    }

    /**
     * @throws Throwable
     */
    public function addItem(?User $user, ?string $guestToken, int $productId, ?int $variantId, int $quantity): Cart
    {
        DB::beginTransaction();

        try {
            $product = Product::query()->active()->findOrFail($productId);
            $variant = $variantId
                ? ProductVariant::query()->active()->where('product_id', $product->id)->findOrFail($variantId)
                : null;

            if ($product->product_type === 'variable' && $variant === null) {
                throw ValidationException::withMessages([
                    'product_variant_id' => 'Please select a product variant.',
                ]);
            }

            $available = $this->inventory->getAvailableStock($product->id, $variant?->id);
            $cart = $this->resolveCart($user, $guestToken);

            $existing = CartItem::query()
                ->where('cart_id', $cart->id)
                ->where('product_id', $product->id)
                ->where('product_variant_id', $variant?->id)
                ->first();

            if ($product->is_preorder && $product->preorder_release_date && $product->preorder_release_date->lt(today())) {
                throw ValidationException::withMessages([
                    'product_id' => 'Pre-order period has ended for this product.',
                ]);
            }

            $newQty = ($existing?->quantity ?? 0) + $quantity;
            if (! $product->is_preorder && $newQty > $available) {
                throw ValidationException::withMessages([
                    'quantity' => "Only {$available} units available in stock.",
                ]);
            }
            if ($product->is_preorder && $product->preorder_limit && $newQty > (int) $product->preorder_limit) {
                throw ValidationException::withMessages([
                    'quantity' => "Pre-order limit is {$product->preorder_limit} units.",
                ]);
            }

            $unitPrice = $variant ? $variant->effective_price : $product->effective_price;

            if ($existing) {
                $existing->update([
                    'quantity' => $newQty,
                    'unit_price' => $unitPrice,
                    'line_total' => round($unitPrice * $newQty, 2),
                ]);
            } else {
                CartItem::query()->create([
                    'cart_id' => $cart->id,
                    'product_id' => $product->id,
                    'product_variant_id' => $variant?->id,
                    'quantity' => $newQty,
                    'unit_price' => $unitPrice,
                    'line_total' => round($unitPrice * $newQty, 2),
                ]);
            }

            $recalculated = $this->recalculate($cart, $user);

            DB::commit();

            return $recalculated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function updateItemQuantity(Cart $cart, CartItem $item, int $quantity, ?User $user = null): Cart
    {
        if ($item->cart_id !== $cart->id) {
            abort(403, 'Cart item does not belong to your cart.');
        }

        DB::beginTransaction();

        try {
            if ($quantity <= 0) {
                $item->delete();
            } else {
                $available = $this->inventory->getAvailableStock($item->product_id, $item->product_variant_id);
                if ($quantity > $available) {
                    throw ValidationException::withMessages([
                        'quantity' => "Only {$available} units available in stock.",
                    ]);
                }

                $unitPrice = $item->variant ? $item->variant->effective_price : $item->product->effective_price;
                $item->update([
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                    'line_total' => round($unitPrice * $quantity, 2),
                ]);
            }

            $recalculated = $this->recalculate($cart, $user);
            DB::commit();

            return $recalculated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function removeItem(Cart $cart, CartItem $item, ?User $user = null): Cart
    {
        if ($item->cart_id !== $cart->id) {
            abort(403, 'Cart item does not belong to your cart.');
        }

        DB::beginTransaction();

        try {
            $item->delete();
            $recalculated = $this->recalculate($cart, $user);
            DB::commit();

            return $recalculated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function applyCoupon(Cart $cart, string $code, ?User $user = null): Cart
    {
        DB::beginTransaction();

        try {
            $cart = $this->loadCartRelations($cart);
            $result = $this->coupons->validateAndCalculate($code, (float) $cart->subtotal, $user);

            $cart->coupon_id = $result['coupon']->id;
            $cart->save();

            $recalculated = $this->recalculate($cart, $user);
            DB::commit();

            return $recalculated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function removeCoupon(Cart $cart, ?User $user = null): Cart
    {
        DB::beginTransaction();

        try {
            $cart->coupon_id = null;
            $cart->save();

            $recalculated = $this->recalculate($cart, $user);
            DB::commit();

            return $recalculated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function updateShippingMethod(Cart $cart, int $shippingMethodId, ?User $user = null): Cart
    {
        DB::beginTransaction();

        try {
            $method = ShippingMethod::query()
                ->select(['id', 'charge'])
                ->active()
                ->findOrFail($shippingMethodId);

            $cart->shipping_charge = (float) $method->charge;
            $cart->save();

            $recalculated = $this->recalculate($cart, $user);
            DB::commit();

            return $recalculated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function recalculate(Cart $cart, ?User $user = null): Cart
    {
        $cart = $this->loadCartRelations($cart);
        $subtotal = 0.0;

        foreach ($cart->items as $item) {
            $unitPrice = $item->variant ? $item->variant->effective_price : $item->product->effective_price;
            $lineTotal = round($unitPrice * $item->quantity, 2);

            if ((float) $item->unit_price !== $unitPrice || (float) $item->line_total !== $lineTotal) {
                $item->update([
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ]);
            }

            $subtotal += $lineTotal;
        }

        $discount = 0.0;
        if ($cart->coupon_id && $subtotal > 0 && $cart->coupon) {
            try {
                $couponResult = $this->coupons->validateAndCalculate($cart->coupon->code, $subtotal, $user);
                $discount = $couponResult['discount'];
            } catch (ValidationException) {
                $cart->coupon_id = null;
            }
        }

        $taxRate = (float) config('voxcart.tax_rate', 0);
        $taxAmount = round(max(0, ($subtotal - $discount) * $taxRate), 2);
        $grandTotal = round(max(0, $subtotal - $discount + (float) $cart->shipping_charge + $taxAmount), 2);

        $cart->update([
            'subtotal' => round($subtotal, 2),
            'discount_amount' => $discount,
            'tax_amount' => $taxAmount,
            'grand_total' => $grandTotal,
        ]);

        return $this->loadCartRelations($cart->fresh());
    }

    private function mergeGuestCart(Cart $userCart, string $guestToken): void
    {
        $guestCart = Cart::query()
            ->where('guest_token', $guestToken)
            ->whereNull('user_id')
            ->with('items')
            ->first();

        if (! $guestCart || $guestCart->id === $userCart->id) {
            return;
        }

        $userCartItems = CartItem::query()
            ->select(['id', 'cart_id', 'product_id', 'product_variant_id', 'quantity'])
            ->where('cart_id', $userCart->id)
            ->get()
            ->keyBy(fn (CartItem $i) => $i->product_id.':'.($i->product_variant_id ?? 0));

        foreach ($guestCart->items as $guestItem) {
            $key = $guestItem->product_id.':'.($guestItem->product_variant_id ?? 0);
            $existing = $userCartItems->get($key);

            if ($existing) {
                $existing->increment('quantity', $guestItem->quantity);
            } else {
                CartItem::query()->create([
                    'cart_id' => $userCart->id,
                    'product_id' => $guestItem->product_id,
                    'product_variant_id' => $guestItem->product_variant_id,
                    'quantity' => $guestItem->quantity,
                    'unit_price' => $guestItem->unit_price,
                    'line_total' => $guestItem->line_total,
                ]);
            }
        }

        $guestCart->delete();
        $this->recalculate($userCart, $userCart->user);
    }

    /**
     * @return array{cart: Cart, shippingMethods: \Illuminate\Database\Eloquent\Collection<int, ShippingMethod>, addresses: \Illuminate\Database\Eloquent\Collection<int, \App\Models\UserAddress>|array<int, never>}
     */
    public function getCheckoutContext(Cart $cart, ?User $user): array
    {
        $shippingMethods = Cache::remember(
            'catalog.shipping_methods',
            300,
            fn () => ShippingMethod::query()->active()->get(['id', 'name', 'code', 'charge', 'estimated_days'])
        );

        if ($shippingMethods->isNotEmpty() && (float) $cart->shipping_charge <= 0) {
            $cart = $this->updateShippingMethod($cart, $shippingMethods->first()->id, $user);
        }

        $addresses = $user?->addresses()->get([
            'id',
            'user_id',
            'label',
            'recipient_name',
            'phone',
            'address_line_1',
            'area',
            'district',
            'city',
            'is_default_shipping',
        ]) ?? [];

        return [
            'cart' => $cart,
            'shippingMethods' => $shippingMethods,
            'addresses' => $addresses,
        ];
    }

    private function loadCartRelations(Cart $cart): Cart
    {
        return $cart->load([
            'coupon:id,code,name,type,value',
            'items' => fn ($q) => $q
                ->select(['id', 'cart_id', 'product_id', 'product_variant_id', 'quantity', 'unit_price', 'line_total'])
                ->with([
                    'product:id,name,slug,sku,price,sale_price',
                    'product.images:id,product_id,url,media_type,is_primary,sort_order',
                    'product.inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
                    'variant:id,product_id,sku,name,price,sale_price,attributes',
                    'variant.inventory:id,product_id,product_variant_id,quantity,reserved_quantity',
                ]),
        ]);
    }
}
