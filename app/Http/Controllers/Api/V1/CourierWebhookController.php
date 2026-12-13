<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\CourierService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourierWebhookController extends Controller
{
    public function __construct(
        private readonly CourierService $courierService
    ) {
    }

    /**
     * Handle inbound status update webhooks from courier providers (Steadfast, Pathao, RedX).
     */
    public function webhook(Request $request, string $provider): JsonResponse
    {
        $handled = $this->courierService->handleWebhook($provider, $request->all(), $request);

        return response()->json([
            'ok' => $handled,
            'provider' => $provider,
        ], $handled ? 200 : 422);
    }
}
