<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Checkout\CaptureLeadRequest;
use App\Http\Requests\Checkout\PlaceOrderRequest;
use App\Http\Resources\OrderResource;
use App\Services\CartService;
use App\Services\CheckoutLeadService;
use App\Services\CheckoutService;
use Illuminate\Http\JsonResponse;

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

    public function captureLead(CaptureLeadRequest $request): JsonResponse
    {
        $lead = $this->leadService->captureLead(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            $request->validated(),
        );

        return response()->json([
            'captured' => $lead !== null,
            'lead_id' => $lead?->id,
        ]);
    }
}
