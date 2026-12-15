<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateAdminOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\AiActionLog;
use App\Models\AiProviderLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\Shipment;
use App\Services\Admin\AdminDashboardService;
use App\Services\AuditService;
use App\Services\CourierService;
use App\Services\FraudCheckService;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AdminDashboardController extends Controller
{
    public function __construct(
        private readonly AdminDashboardService $dashboardService,
        private readonly OrderService $orderService,
        private readonly AuditService $audit,
        private readonly CourierService $courierService,
        private readonly FraudCheckService $fraudCheckService,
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
            'categories' => Cache::remember('admin.product_filter_categories', 300, fn () => Category::query()->select(['id', 'name'])->active()->orderBy('name')->get()),
            'brands' => Cache::remember('admin.product_filter_brands', 300, fn () => Brand::query()->select(['id', 'name'])->active()->orderBy('name')->get()),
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
        $paymentMethod = trim((string) $request->input('payment_method', ''));
        $paymentStatus = trim((string) $request->input('payment_status', ''));
        $courier = trim((string) $request->input('courier', ''));

        $orders = Order::query()
            ->select([
                'id',
                'order_number',
                'customer_name',
                'customer_email',
                'customer_phone',
                'status',
                'payment_status',
                'payment_method',
                'shipping_method_id',
                'subtotal',
                'discount_amount',
                'shipping_charge',
                'tax_amount',
                'grand_total',
                'notes',
                'follow_up_at',
                'created_at',
            ])
            ->with([
                'shipment',
                'shippingMethod:id,name',
                'items:id,order_id,product_id,product_variant_id,product_name,sku,variant_name,unit_price,quantity,line_total',
                'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,city,district',
            ])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('order_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_phone', 'like', "%{$search}%")
                        ->orWhereHas('shipment', fn ($sq) => $sq->where('tracking_number', 'like', "%{$search}%"));
                });
            })
            ->when($status === 'incomplete', function ($query): void {
                $query->whereIn('payment_status', ['pending', 'unpaid', 'failed'])
                    ->where('payment_method', '!=', 'cod')
                    ->whereNotIn('status', ['cancelled', 'returned', 'refunded', 'delivered']);
            })
            ->when($status !== '' && $status !== 'incomplete', fn ($q) => $q->where('status', $status))
            ->when($paymentMethod !== '', fn ($q) => $q->where('payment_method', $paymentMethod))
            ->when($paymentStatus !== '', fn ($q) => $q->where('payment_status', $paymentStatus))
            ->when($courier === 'unassigned', fn ($q) => $q->whereDoesntHave('shipment'))
            ->when($courier !== '' && $courier !== 'unassigned', fn ($q) => $q->whereHas('shipment', fn ($sq) => $sq->where('courier_name', $courier)))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        $countsRow = Order::query()
            ->selectRaw("
                COUNT(*) as all_count,
                SUM(CASE WHEN payment_status IN ('pending', 'unpaid', 'failed') AND payment_method != 'cod' AND status NOT IN ('cancelled', 'returned', 'refunded', 'delivered') THEN 1 ELSE 0 END) as incomplete_count,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_count,
                SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END) as on_hold_count,
                SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing_count,
                SUM(CASE WHEN status = 'packed' THEN 1 ELSE 0 END) as packed_count,
                SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) as shipped_count,
                SUM(CASE WHEN status = 'out_for_delivery' THEN 1 ELSE 0 END) as out_for_delivery_count,
                SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as delivered_count,
                SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) as returned_count,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_count
            ")
            ->first();

        return Inertia::render('Admin/Orders', [
            'orders' => $orders,
            'fraudSummaries' => $this->fraudCheckService->checkPhonesBatch(
                $orders->getCollection()->pluck('customer_phone')->filter()->values()->all()
            ),
            'statusCounts' => [
                'all' => (int) ($countsRow?->all_count ?? 0),
                'incomplete' => (int) ($countsRow?->incomplete_count ?? 0),
                'pending' => (int) ($countsRow?->pending_count ?? 0),
                'confirmed' => (int) ($countsRow?->confirmed_count ?? 0),
                'on_hold' => (int) ($countsRow?->on_hold_count ?? 0),
                'processing' => (int) ($countsRow?->processing_count ?? 0),
                'packed' => (int) ($countsRow?->packed_count ?? 0),
                'shipped' => (int) ($countsRow?->shipped_count ?? 0),
                'out_for_delivery' => (int) ($countsRow?->out_for_delivery_count ?? 0),
                'delivered' => (int) ($countsRow?->delivered_count ?? 0),
                'returned' => (int) ($countsRow?->returned_count ?? 0),
                'cancelled' => (int) ($countsRow?->cancelled_count ?? 0),
            ],
            'couriers' => [
                'Steadfast',
                'Pathao',
                'RedX',
                'Paperfly',
                'eCourier',
                'Sundarban Courier',
                'SA Paribahan',
                'Self Delivery',
            ],
            'validTransitions' => Order::VALID_TRANSITIONS,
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

    /**
     * @throws Throwable
     */
    public function assignCourier(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'courier_name' => ['required', 'string', 'max:100'],
            'tracking_number' => ['nullable', 'string', 'max:100'],
            'mark_shipped' => ['nullable', 'boolean'],
        ]);

        DB::beginTransaction();

        try {
            $dispatch = $this->courierService->dispatchParcel(
                $order,
                trim($validated['courier_name']),
                $validated['tracking_number'] ?? null
            );
            $tracking = $dispatch['tracking_number'];
            $markShipped = (bool) ($validated['mark_shipped'] ?? false);

            Shipment::query()->updateOrCreate(
                ['order_id' => $order->id],
                [
                    'courier_name' => $dispatch['courier_name'],
                    'tracking_number' => $tracking,
                    'status' => $markShipped ? 'shipped' : 'assigned',
                    'shipped_at' => $markShipped ? now() : null,
                ]
            );

            if ($markShipped && $order->canTransitionTo('shipped')) {
                $this->orderService->transitionStatus(
                    $order,
                    'shipped',
                    $request->user(),
                    "Assigned to {$dispatch['courier_name']} ({$tracking})"
                );
            }

            $this->audit->log(
                'order.courier_assigned',
                $request->user(),
                $order,
                null,
                [
                    'order_number' => $order->order_number,
                    'courier_name' => $dispatch['courier_name'],
                    'tracking_number' => $tracking,
                    'api_dispatched' => $dispatch['api_dispatched'],
                    'mark_shipped' => $markShipped,
                ],
                $request,
            );

            DB::commit();

            return back()->with('success', "Courier {$dispatch['courier_name']} assigned to {$order->order_number} ({$dispatch['message']}).");
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function syncCourierStatus(Request $request, Order $order): RedirectResponse
    {
        $result = $this->courierService->syncStatusFromCourier($order, $request->user());

        if (! $result['synced']) {
            return back()->with('info', $result['message']);
        }

        return back()->with('success', $result['message']);
    }

    public function checkCustomerFraud(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:30'],
        ]);

        return response()->json(
            $this->fraudCheckService->checkPhone((string) $validated['phone'], true)
        );
    }

    /**
     * @throws Throwable
     */
    public function editOrder(Order $order): Response
    {
        $order->load([
            'items:id,order_id,product_id,product_variant_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,city,district',
            'shipment',
            'statusHistories:id,order_id,changed_by,from_status,to_status,note,created_at',
            'statusHistories.actor:id,name',
        ]);

        $digits = preg_replace('/\D+/', '', (string) $order->customer_phone) ?? '';
        $suffix = strlen($digits) >= 10 ? substr($digits, -10) : '';

        $customerOrders = Order::query()
            ->select([
                'id',
                'order_number',
                'customer_name',
                'customer_phone',
                'status',
                'payment_status',
                'payment_method',
                'grand_total',
                'follow_up_at',
                'created_at',
            ])
            ->with('shipment')
            ->where(function ($q) use ($order, $suffix): void {
                $q->where('customer_phone', $order->customer_phone);
                if ($suffix !== '') {
                    $q->orWhere('customer_phone', 'like', "%{$suffix}");
                }
            })
            ->latest('id')
            ->limit(30)
            ->get();

        return Inertia::render('Admin/OrderEdit', [
            'order' => $order,
            'customerOrders' => $customerOrders,
            'fraudSummary' => $this->fraudCheckService->checkPhone((string) $order->customer_phone),
            'couriers' => [
                'Steadfast',
                'Pathao',
                'RedX',
                'Paperfly',
                'eCourier',
                'Sundarban Courier',
                'SA Paribahan',
                'Self Delivery',
            ],
            'validTransitions' => Order::VALID_TRANSITIONS,
        ]);
    }

    /**
     * @throws Throwable
     */
    public function updateOrder(UpdateAdminOrderRequest $request, Order $order): RedirectResponse
    {
        $this->orderService->updateOrderFromAdmin($order, $request->validated(), $request->user());

        return back()->with('success', "Order {$order->order_number} updated successfully.");
    }

    public function searchOrderProducts(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));

        $products = Product::query()
            ->select(['id', 'name', 'sku', 'price', 'sale_price'])
            ->where('status', 'active')
            ->with(['variants:id,product_id,name,sku,price,sale_price,is_active'])
            ->when($q !== '', function ($query) use ($q): void {
                $query->where(function ($sub) use ($q): void {
                    $sub->where('name', 'like', "%{$q}%")
                        ->orWhere('sku', 'like', "%{$q}%");
                });
            })
            ->latest('id')
            ->limit(15)
            ->get();

        $results = [];
        foreach ($products as $product) {
            $basePrice = (float) ($product->sale_price !== null && (float) $product->sale_price > 0
                ? $product->sale_price
                : $product->price);

            $activeVariants = $product->variants->where('is_active', true);
            if ($activeVariants->isEmpty()) {
                $results[] = [
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                    'product_name' => $product->name,
                    'variant_name' => null,
                    'sku' => $product->sku,
                    'unit_price' => $basePrice,
                ];
            } else {
                foreach ($activeVariants as $variant) {
                    $vPrice = (float) ($variant->sale_price !== null && (float) $variant->sale_price > 0
                        ? $variant->sale_price
                        : ($variant->price ?? $basePrice));

                    $results[] = [
                        'product_id' => $product->id,
                        'product_variant_id' => $variant->id,
                        'product_name' => $product->name,
                        'variant_name' => $variant->name,
                        'sku' => $variant->sku ?: $product->sku,
                        'unit_price' => $vPrice,
                    ];
                }
            }
        }

        return response()->json(['products' => $results]);
    }

    public function updatePaymentStatus(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'payment_status' => ['required', 'in:unpaid,paid,failed,refunded'],
        ]);

        $oldPaymentStatus = $order->payment_status;
        $order->update([
            'payment_status' => $validated['payment_status'],
        ]);

        $this->audit->log(
            'order.payment_status_updated',
            $request->user(),
            $order,
            ['payment_status' => $oldPaymentStatus],
            ['payment_status' => $validated['payment_status'], 'order_number' => $order->order_number],
            $request,
        );

        return back()->with('success', "Payment status for {$order->order_number} updated to {$validated['payment_status']}.");
    }

    /**
     * @throws Throwable
     */
    public function bulkUpdateOrders(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
            'action' => ['required', 'in:status,payment_status,courier'],
            'status' => ['required_if:action,status', 'nullable', 'in:pending,confirmed,processing,packed,shipped,out_for_delivery,delivered,cancelled,returned,refunded'],
            'payment_status' => ['required_if:action,payment_status', 'nullable', 'in:unpaid,paid,failed,refunded'],
            'courier_name' => ['required_if:action,courier', 'nullable', 'string', 'max:100'],
            'mark_shipped' => ['nullable', 'boolean'],
        ]);

        $orderIds = array_values(array_unique($validated['order_ids']));
        $action = $validated['action'];

        DB::beginTransaction();

        try {
            $orders = Order::query()
                ->whereIn('id', $orderIds)
                ->with('items')
                ->get();

            $updatedCount = 0;
            $skippedCount = 0;

            if ($action === 'payment_status') {
                $updatedCount = Order::query()
                    ->whereIn('id', $orderIds)
                    ->update(['payment_status' => $validated['payment_status']]);
            } elseif ($action === 'status') {
                $targetStatus = (string) $validated['status'];
                foreach ($orders as $order) {
                    if ($order->status === $targetStatus) {
                        continue;
                    }
                    if ($order->canTransitionTo($targetStatus)) {
                        $this->orderService->transitionStatus($order, $targetStatus, $request->user(), 'Bulk status update');
                        $updatedCount++;
                    } else {
                        $skippedCount++;
                    }
                }
            } elseif ($action === 'courier') {
                $courierName = trim((string) $validated['courier_name']);
                $markShipped = (bool) ($validated['mark_shipped'] ?? false);

                foreach ($orders as $order) {
                    $tracking = 'TRK-'.$order->order_number;
                    Shipment::query()->updateOrCreate(
                        ['order_id' => $order->id],
                        [
                            'courier_name' => $courierName,
                            'tracking_number' => $tracking,
                            'status' => $markShipped ? 'shipped' : 'assigned',
                            'shipped_at' => $markShipped ? now() : null,
                        ]
                    );

                    if ($markShipped && $order->canTransitionTo('shipped')) {
                        $this->orderService->transitionStatus(
                            $order,
                            'shipped',
                            $request->user(),
                            "Bulk assigned to {$courierName} ({$tracking})"
                        );
                    }
                    $updatedCount++;
                }
            }

            $this->audit->log(
                'order.bulk_updated',
                $request->user(),
                null,
                null,
                [
                    'action' => $action,
                    'order_ids' => $orderIds,
                    'updated_count' => $updatedCount,
                    'skipped_count' => $skippedCount,
                ],
                $request,
            );

            DB::commit();

            $msg = "Bulk updated {$updatedCount} order(s).";
            if ($skippedCount > 0) {
                $msg .= " {$skippedCount} order(s) skipped due to invalid status transition.";
            }

            return back()->with('success', $msg);
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function invoice(Request $request, Order $order): Response|JsonResponse
    {
        $order->load([
            'items:id,order_id,product_id,product_name,sku,variant_name,unit_price,quantity,line_total',
            'items.product:id,slug',
            'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
            'shipment',
        ]);

        $resolved = (new OrderResource($order))->resolve();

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

        $orders = Order::query()
            ->select([
                'id',
                'order_number',
                'customer_name',
                'customer_email',
                'customer_phone',
                'status',
                'payment_status',
                'payment_method',
                'subtotal',
                'discount_amount',
                'shipping_charge',
                'tax_amount',
                'grand_total',
                'notes',
                'created_at',
            ])
            ->whereIn('id', $ids)
            ->with([
                'items:id,order_id,product_id,product_name,sku,variant_name,unit_price,quantity,line_total',
                'items.product:id,slug',
                'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,district,city,country',
                'shipment',
            ])
            ->latest('id')
            ->get();

        abort_if($orders->isEmpty(), 404);

        return Inertia::render('Admin/BulkInvoices', [
            'orders' => OrderResource::collection($orders)->resolve(),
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
            'actionLogs' => AiActionLog::query()
                ->select(['id', 'ai_conversation_id', 'user_id', 'intent', 'status', 'result_summary', 'created_at'])
                ->latest('id')
                ->limit(30)
                ->get(),
            'providerLogs' => AiProviderLog::query()
                ->select(['id', 'provider', 'model', 'prompt_version', 'latency_ms', 'tokens_used', 'status', 'error_message', 'created_at'])
                ->latest('id')
                ->limit(30)
                ->get(),
            'lowStock' => Inventory::query()
                ->select(['id', 'product_id', 'quantity', 'reserved_quantity', 'low_stock_threshold'])
                ->lowStock()
                ->with('product:id,name,sku')
                ->limit(20)
                ->get(),
        ]);
    }
}
