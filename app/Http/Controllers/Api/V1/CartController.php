<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Cart\AddCartItemRequest;
use App\Http\Requests\Cart\ApplyCouponRequest;
use App\Http\Requests\Cart\UpdateCartItemRequest;
use App\Http\Requests\Cart\UpdateShippingMethodRequest;
use App\Http\Resources\CartResource;
use App\Models\CartItem;
use App\Services\CartService;
use Illuminate\Http\Request;

class CartController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
    ) {}

    public function show(Request $request): CartResource
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        return new CartResource($cart);
    }

    public function storeItem(AddCartItemRequest $request): CartResource
    {
        $cart = $this->cartService->addItem(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            (int) $request->validated('product_id'),
            $request->validated('product_variant_id') ? (int) $request->validated('product_variant_id') : null,
            (int) $request->validated('quantity'),
        );

        return new CartResource($cart);
    }

    public function updateItem(UpdateCartItemRequest $request, CartItem $item): CartResource
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $updated = $this->cartService->updateItemQuantity(
            $cart,
            $item,
            (int) $request->validated('quantity'),
            $request->user(),
        );

        return new CartResource($updated);
    }

    public function removeItem(Request $request, CartItem $item): CartResource
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $updated = $this->cartService->removeItem($cart, $item, $request->user());

        return new CartResource($updated);
    }

    public function applyCoupon(ApplyCouponRequest $request): CartResource
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $updated = $this->cartService->applyCoupon(
            $cart,
            $request->validated('coupon_code'),
            $request->user(),
        );

        return new CartResource($updated);
    }

    public function removeCoupon(Request $request): CartResource
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $updated = $this->cartService->removeCoupon($cart, $request->user());

        return new CartResource($updated);
    }

    public function updateShipping(UpdateShippingMethodRequest $request): CartResource
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $updated = $this->cartService->updateShippingMethod(
            $cart,
            (int) $request->validated('shipping_method_id'),
            $request->user(),
        );

        return new CartResource($updated);
    }
}
