<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Checkout\PlaceOrderRequest;
use App\Http\Resources\OrderResource;
use App\Services\CartService;
use App\Services\CheckoutLeadService;
use App\Services\CheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(
        private readonly CheckoutService $checkoutService,
        private readonly CartService $cartService,
        private readonly CheckoutLeadService $leadService,
    ) {}

    public function store(PlaceOrderRequest $request): JsonResponse
    {
        $order = $this->checkoutService->placeOrder(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            $request->validated(),
        );

        return (new OrderResource($order))
            ->response()
            ->setStatusCode(201);
    }

    public function captureLead(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_email' => ['nullable', 'string', 'max:150'],
            'address_line_1' => ['nullable', 'string', 'max:255'],
            'district' => ['nullable', 'string', 'max:100'],
            'city' => ['nullable', 'string', 'max:100'],
        ]);

        $lead = $this->leadService->captureLead(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            $validated,
        );

        return response()->json([
            'captured' => $lead !== null,
            'lead_id' => $lead?->id,
        ]);
    }
}
