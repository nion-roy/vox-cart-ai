<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\AiActionLog;
use App\Models\AiProviderLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Services\Admin\AdminDashboardService;
use App\Services\OrderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function __construct(
        private readonly AdminDashboardService $dashboardService,
        private readonly OrderService $orderService,
    ) {}

    public function index(): Response
    {
        return Inertia::render('Admin/Dashboard', $this->dashboardService->getMetrics());
    }

    public function products(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;

        $search = trim((string) $request->input('search', ''));
        $categoryId = trim((string) $request->input('category_id', ''));
        $brandId = trim((string) $request->input('brand_id', ''));
        $status = trim((string) $request->input('status', ''));

        $products = Product::query()
            ->select(['id', 'category_id', 'brand_id', 'name', 'slug', 'sku', 'price', 'sale_price', 'status', 'sales_count'])
            ->with(['category:id,name', 'brand:id,name', 'inventories:id,product_id,quantity,reserved_quantity'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->when($categoryId !== '', fn ($q) => $q->where('category_id', (int) $categoryId))
            ->when($brandId !== '', fn ($q) => $q->where('brand_id', (int) $brandId))
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Products', [
            'products' => $products,
            'categories' => Category::query()->select(['id', 'name'])->active()->orderBy('name')->get(),
            'brands' => Brand::query()->select(['id', 'name'])->active()->orderBy('name')->get(),
            'filters' => [
                'search' => $search,
                'category_id' => $categoryId,
                'brand_id' => $brandId,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function orders(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;

        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $orders = Order::query()
            ->select(['id', 'order_number', 'customer_name', 'customer_phone', 'status', 'payment_status', 'payment_method', 'grand_total', 'created_at'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('order_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_phone', 'like', "%{$search}%");
                });
            })
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Orders', [
            'orders' => $orders,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function invoice(Order $order): Response
    {
        $order->load(['items', 'addresses', 'shipment']);

        return Inertia::render('Admin/OrderInvoice', [
            'order' => (new OrderResource($order))->resolve(),
        ]);
    }

    public function updateOrderStatus(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:pending,confirmed,processing,packed,shipped,out_for_delivery,delivered,cancelled,returned,refunded'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $this->orderService->transitionStatus($order, $validated['status'], $request->user(), $validated['note'] ?? null);

        return back()->with('success', "Order {$order->order_number} updated to {$validated['status']}.");
    }

    public function aiLogs(): Response
    {
        return Inertia::render('Admin/AiLogs', [
            'actionLogs' => AiActionLog::query()->latest('id')->limit(30)->get(),
            'providerLogs' => AiProviderLog::query()->latest('id')->limit(30)->get(),
            'lowStock' => Inventory::query()->lowStock()->with('product:id,name,sku')->limit(20)->get(),
        ]);
    }
}
