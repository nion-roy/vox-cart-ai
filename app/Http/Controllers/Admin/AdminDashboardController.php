<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AssignCourierRequest;
use App\Http\Requests\Admin\BulkUpdateOrdersRequest;
use App\Http\Requests\Admin\CheckCustomerFraudRequest;
use App\Http\Requests\Admin\UpdateAdminOrderRequest;
use App\Http\Requests\Admin\UpdateOrderStatusRequest;
use App\Http\Requests\Admin\UpdatePaymentStatusRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\Admin\AdminDashboardService;
use App\Services\CourierService;
use App\Services\FraudCheckService;
use App\Services\OrderService;
use App\Support\AdminDateRange;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function __construct(
        private readonly AdminDashboardService $dashboardService,
        private readonly OrderService $orderService,
        private readonly CourierService $courierService,
        private readonly FraudCheckService $fraudCheckService,
    ) {}

    public function index(Request $request): Response
    {
        return Inertia::render('Admin/Dashboard', $this->dashboardService->getMetrics(AdminDateRange::fromRequest($request)));
    }

    public function updateDateFilter(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => ['nullable', 'date_format:Y-m-d'],
        ]);

        AdminDateRange::saveToSession(
            $request,
            $validated['date_from'] ?? null,
            $validated['date_to'] ?? null,
        );

        return back();
    }

    public function orders(Request $request): Response
    {
        $perPage = $this->dashboardService->resolvePerPage($request, 10);
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));
        $paymentMethod = trim((string) $request->input('payment_method', ''));
        $paymentStatus = trim((string) $request->input('payment_status', ''));
        $courier = trim((string) $request->input('courier', ''));
        $range = AdminDateRange::fromRequest($request);

        $data = $this->dashboardService->getOrdersIndexData(
            $search,
            $status,
            $paymentMethod,
            $paymentStatus,
            $courier,
            $perPage,
            $range,
        );

        return Inertia::render('Admin/Orders', [
            ...$data,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'payment_method' => $paymentMethod,
                'payment_status' => $paymentStatus,
                'courier' => $courier,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function assignCourier(AssignCourierRequest $request, Order $order): RedirectResponse
    {
        $dispatch = $this->dashboardService->assignCourier(
            $order,
            $request->validated(),
            $request->user(),
            $request,
        );

        return back()->with('success', "Courier {$dispatch['courier_name']} assigned to {$order->order_number} ({$dispatch['message']}).");
    }

    public function syncCourierStatus(Request $request, Order $order): RedirectResponse
    {
        $result = $this->courierService->syncStatusFromCourier($order, $request->user());

        return back()->with($result['synced'] ? 'success' : 'info', $result['message']);
    }

    public function checkCustomerFraud(CheckCustomerFraudRequest $request): JsonResponse
    {
        return response()->json(
            $this->fraudCheckService->checkPhone($request->string('phone')->toString(), true)
        );
    }

    public function editOrder(Order $order): Response
    {
        return Inertia::render('Admin/OrderEdit', $this->dashboardService->getEditOrderData($order));
    }

    public function updateOrder(UpdateAdminOrderRequest $request, Order $order): RedirectResponse
    {
        $this->orderService->updateOrderFromAdmin($order, $request->validated(), $request->user());

        return back()->with('success', "Order {$order->order_number} updated successfully.");
    }

    public function searchOrderProducts(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));

        return response()->json([
            'products' => $this->dashboardService->searchOrderProducts($q),
        ]);
    }

    public function updatePaymentStatus(UpdatePaymentStatusRequest $request, Order $order): RedirectResponse
    {
        $paymentStatus = $request->string('payment_status')->toString();
        $this->dashboardService->updatePaymentStatus($order, $paymentStatus, $request->user(), $request);

        return back()->with('success', "Payment status for {$order->order_number} updated to {$paymentStatus}.");
    }

    public function bulkUpdateOrders(BulkUpdateOrdersRequest $request): RedirectResponse
    {
        $result = $this->dashboardService->bulkUpdateOrders($request->validated(), $request->user(), $request);

        $msg = "Bulk updated {$result['updated_count']} order(s).";
        if ($result['skipped_count'] > 0) {
            $msg .= " {$result['skipped_count']} order(s) skipped due to invalid status transition.";
        }

        return back()->with('success', $msg);
    }

    public function invoice(Request $request, Order $order): Response|JsonResponse
    {
        $resolved = (new OrderResource($this->orderService->loadOrderInvoice($order)))->resolve();

        if ($request->wantsJson()) {
            return response()->json(['order' => $resolved]);
        }

        return Inertia::render('Admin/OrderInvoice', [
            'order' => $resolved,
        ]);
    }

    public function bulkInvoices(Request $request): Response
    {
        $rawIds = (string) $request->input('ids', '');
        $ids = array_values(array_unique(array_filter(array_map('intval', explode(',', $rawIds)))));
        abort_if($ids === [], 404);

        $orders = $this->dashboardService->getBulkInvoiceOrders($ids);
        abort_if($orders->isEmpty(), 404);

        return Inertia::render('Admin/BulkInvoices', [
            'orders' => OrderResource::collection($orders)->resolve(),
        ]);
    }

    public function updateOrderStatus(UpdateOrderStatusRequest $request, Order $order): RedirectResponse
    {
        $status = $request->string('status')->toString();
        $this->orderService->transitionStatus(
            $order,
            $status,
            $request->user(),
            $request->input('note'),
        );

        return back()->with('success', "Order {$order->order_number} updated to {$status}.");
    }

    public function aiLogs(Request $request): Response
    {
        $tab = in_array($request->input('tab'), ['actions', 'providers'], true)
            ? (string) $request->input('tab')
            : 'actions';
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));
        $perPage = $this->dashboardService->resolvePerPage($request, 10);

        return Inertia::render('Admin/AiLogs', [
            ...$this->dashboardService->getAiLogs($tab, $search, $status, $perPage, AdminDateRange::fromRequest($request)),
            'filters' => [
                'tab' => $tab,
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }
}
