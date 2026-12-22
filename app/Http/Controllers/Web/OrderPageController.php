<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\TrackOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class OrderPageController extends Controller
{
    public function __construct(
        private readonly OrderService $orderService,
    ) {}

    public function index(Request $request): Response
    {
        $orders = $this->orderService->listForUser($request->user());

        return Inertia::render('Customer/Orders', [
            'orders' => OrderResource::collection($orders),
        ]);
    }

    public function show(Order $order): Response
    {
        Gate::authorize('view', $order);

        return Inertia::render('Customer/OrderDetail', [
            'order' => (new OrderResource($this->orderService->loadOrderDetails($order)))->resolve(),
        ]);
    }

    public function invoice(Order $order): Response
    {
        Gate::authorize('view', $order);

        return Inertia::render('Customer/OrderInvoice', [
            'order' => (new OrderResource($this->orderService->loadOrderInvoice($order)))->resolve(),
        ]);
    }

    public function track(TrackOrderRequest $request): JsonResponse
    {
        $order = $this->orderService->trackByOrderNumberAndPhone(
            $request->string('order_number')->toString(),
            $request->string('phone')->toString(),
        );

        if ($order === null) {
            return response()->json([
                'message' => 'No matching order found. Please check your invoice/order number and phone number.',
            ], 404);
        }

        return response()->json([
            'data' => (new OrderResource($order))->resolve(),
        ]);
    }
}
