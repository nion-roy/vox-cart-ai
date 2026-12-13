<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\ShippingMethod;
use App\Services\CartService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CartPageController extends Controller
{
    public function __construct(
        private readonly CartService $cartService,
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

        $shippingMethods = ShippingMethod::query()->active()->get(['id', 'name', 'code', 'charge', 'estimated_days']);
        $addresses = $request->user()?->addresses()->get() ?? [];

        return Inertia::render('Storefront/Checkout', [
            'cart' => (new CartResource($cart))->resolve(),
            'shippingMethods' => $shippingMethods,
            'addresses' => $addresses,
        ]);
    }

    public function thankYou(Request $request, Order $order): Response
    {
        $user = $request->user();
        $guestToken = $this->cartService->resolveGuestToken($request);

        if ($order->user_id !== null) {
            abort_unless($user && ($user->id === $order->user_id || $user->isAdmin()), 403);
        } else {
            abort_unless($guestToken && $order->guest_token === $guestToken, 403);
        }

        $order->load(['items', 'addresses', 'shipment']);

        return Inertia::render('Storefront/ThankYou', [
            'order' => (new OrderResource($order))->resolve(),
        ]);
    }
}
