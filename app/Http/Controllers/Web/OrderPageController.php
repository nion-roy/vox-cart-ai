<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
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
}
