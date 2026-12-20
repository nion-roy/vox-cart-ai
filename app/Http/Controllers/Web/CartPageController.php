<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\CartService;
use App\Services\OrderService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CartPageController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
        private readonly OrderService $orderService,
    ) {}

    public function cart(Request $request): Response
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        return Inertia::render('Storefront/Cart', [
            'cart' => (new CartResource($cart))->resolve(),
        ]);
    }

    public function checkout(Request $request): Response
    {
        $cart = $this->cartService->resolveCart(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        abort_if($cart->items->isEmpty(), 404);

        $context = $this->cartService->getCheckoutContext($cart, $request->user());

        return Inertia::render('Storefront/Checkout', [
            'cart' => (new CartResource($context['cart']))->resolve(),
            'shippingMethods' => $context['shippingMethods'],
            'addresses' => $context['addresses'],
        ]);
    }

    public function thankYou(Request $request, Order $order): Response
    {
        $loadedOrder = $this->orderService->authorizeAndLoadThankYouOrder(
            $order,
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        return Inertia::render('Storefront/ThankYou', [
            'order' => (new OrderResource($loadedOrder))->resolve(),
        ]);
    }
}
