<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\CartResource;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Models\ShippingMethod;
use App\Services\CartService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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

        $shippingMethods = Cache::remember(
            'catalog.shipping_methods',
            300,
            fn () => ShippingMethod::query()->active()->get(['id', 'name', 'code', 'charge', 'estimated_days'])
        );
        if ($shippingMethods->isNotEmpty() && (float) $cart->shipping_charge <= 0) {
            $cart = $this->cartService->updateShippingMethod($cart, $shippingMethods->first()->id, $request->user());
        }

        $addresses = $request->user()?->addresses()->get([
            'id',
            'user_id',
            'label',
            'recipient_name',
            'phone',
            'address_line_1',
            'district',
            'city',
            'is_default_shipping',
        ]) ?? [];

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

        $order->load([
            'items:id,order_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'shipment',
        ]);

        return Inertia::render('Storefront/ThankYou', [
            'order' => (new OrderResource($order))->resolve(),
        ]);
    }
}
