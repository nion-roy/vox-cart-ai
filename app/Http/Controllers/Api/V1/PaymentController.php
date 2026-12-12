<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Services\Payment\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentService $paymentService,
    ) {}

    public function initiate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'order_id' => ['required', 'integer', 'exists:orders,id'],
            'gateway' => ['required', 'in:cod,sslcommerz,bkash'],
        ]);

        $order = Order::query()->findOrFail($validated['order_id']);
        if ($request->user()) {
            Gate::authorize('view', $order);
        }

        $result = $this->paymentService->initiate($order, $validated['gateway']);

        return response()->json($result);
    }

    public function webhook(Request $request, string $provider): JsonResponse
    {
        $result = $this->paymentService->handleWebhook($provider, $request);

        return response()->json($result);
    }
}
