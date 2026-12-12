<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        return OrderResource::collection($this->orderService->listForUser($request->user()));
    }

    public function show(Order $order): OrderResource
    {
        Gate::authorize('view', $order);

        return new OrderResource($order->load(['items', 'addresses', 'statusHistories', 'shipment']));
    }

    public function tracking(Order $order): JsonResponse
    {
        Gate::authorize('view', $order);
        $order->load(['statusHistories', 'shipment']);

        return response()->json([
            'order_number' => $order->order_number,
            'status' => $order->status,
            'payment_status' => $order->payment_status,
            'shipment' => $order->shipment,
            'timeline' => $order->statusHistories,
        ]);
    }

    public function cancel(Request $request, Order $order): OrderResource
    {
        Gate::authorize('cancel', $order);

        $updated = $this->orderService->transitionStatus(
            $order,
            'cancelled',
            $request->user(),
            $request->input('reason', 'Cancelled by customer'),
        );

        return new OrderResource($updated);
    }
}
