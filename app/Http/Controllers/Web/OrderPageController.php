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
        $order->load([
            'items:id,order_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'statusHistories:id,order_id,from_status,to_status,note,created_at',
            'shipment',
        ]);

        return Inertia::render('Customer/OrderDetail', [
            'order' => (new OrderResource($order))->resolve(),
        ]);
    }
}
