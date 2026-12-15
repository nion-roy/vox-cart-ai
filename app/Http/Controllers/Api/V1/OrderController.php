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

        return new OrderResource($order->load([
            'items:id,order_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'statusHistories:id,order_id,from_status,to_status,note,created_at',
            'shipment',
        ]));
    }

    public function tracking(Order $order): JsonResponse
    {
        Gate::authorize('view', $order);
        $order->load([
            'statusHistories:id,order_id,from_status,to_status,note,created_at',
            'shipment',
        ]);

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
