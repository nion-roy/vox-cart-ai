<?php

namespace App\Services\Admin;

use App\Models\AiActionLog;
use App\Models\AiProviderLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\CheckoutLead;
use App\Models\ContactMessage;
use App\Models\Coupon;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Shipment;
use App\Models\User;
use App\Services\AuditService;
use App\Services\CourierService;
use App\Services\FraudCheckService;
use App\Services\OrderService;
use App\Support\AdminDateRange;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class AdminDashboardService
{
    public const COURIERS = [
        'Steadfast',
        'Pathao',
        'RedX',
        'Paperfly',
        'eCourier',
        'Sundarban Courier',
        'SA Paribahan',
        'Self Delivery',
    ];

    public function __construct(
        private readonly OrderService $orderService,
        private readonly AuditService $audit,
        private readonly CourierService $courierService,
        private readonly FraudCheckService $fraudCheckService,
    ) {}

    public function resolvePerPage(Request $request, int $default = 10): int
    {
        $perPage = (int) $request->input('per_page');

        return in_array($perPage, [10, 25, 50, 100], true) ? $perPage : $default;
    }

    /**
     * Gather real-time store metrics from the database.
     *
     * @return array<string, mixed>
     */
    public function getMetrics(?AdminDateRange $range = null): array
    {
        $range ??= new AdminDateRange();
        $todayStart = now()->startOfDay();

        $orderQuery = Order::query()
            ->selectRaw("
                COALESCE(SUM(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN grand_total ELSE 0 END), 0) as total_sales,
                COALESCE(SUM(CASE WHEN created_at >= ? AND status NOT IN ('cancelled', 'refunded') THEN grand_total ELSE 0 END), 0) as today_sales,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' AND status NOT IN ('cancelled', 'refunded') THEN grand_total ELSE 0 END), 0) as paid_sales,
                COALESCE(SUM(CASE WHEN payment_status = 'unpaid' AND status NOT IN ('cancelled', 'refunded') THEN grand_total ELSE 0 END), 0) as unpaid_sales,
                COALESCE(SUM(CASE WHEN status = 'pending' THEN grand_total ELSE 0 END), 0) as pending_valuation,
                COALESCE(SUM(CASE WHEN status IN ('confirmed', 'processing') THEN grand_total ELSE 0 END), 0) as processing_valuation,
                COALESCE(SUM(CASE WHEN status = 'shipped' THEN grand_total ELSE 0 END), 0) as shipped_valuation,
                COALESCE(SUM(CASE WHEN status = 'delivered' THEN grand_total ELSE 0 END), 0) as delivered_valuation,
                COALESCE(SUM(CASE WHEN status IN ('cancelled', 'refunded') THEN grand_total ELSE 0 END), 0) as cancelled_valuation,
                COALESCE(SUM(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN discount_amount ELSE 0 END), 0) as total_discounts,
                COUNT(*) as total_orders,
                SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as today_orders,
                SUM(CASE WHEN payment_status = 'paid' AND status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) as paid_orders,
                SUM(CASE WHEN payment_status = 'unpaid' AND status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) as unpaid_orders,
                SUM(CASE WHEN payment_method = 'cod' AND status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) as cod_orders,
                SUM(CASE WHEN discount_amount > 0 AND status NOT IN ('cancelled', 'refunded') THEN 1 ELSE 0 END) as discounted_orders,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed_orders,
                SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing_orders,
                SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) as shipped_orders,
                SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as completed_orders,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_orders,
                SUM(CASE WHEN status = 'refunded' THEN 1 ELSE 0 END) as refunded_orders,
                SUM(CASE WHEN follow_up_at IS NOT NULL AND status NOT IN ('delivered', 'cancelled', 'refunded') THEN 1 ELSE 0 END) as followup_orders
            ", [$todayStart, $todayStart]);
        $range->apply($orderQuery, 'created_at');
        $orderStats = $orderQuery->first();

        $leadQuery = CheckoutLead::query()
            ->selectRaw("
                SUM(CASE WHEN status = 'incomplete' THEN 1 ELSE 0 END) as pending_leads,
                COALESCE(SUM(CASE WHEN status = 'incomplete' THEN cart_total ELSE 0 END), 0) as leads_potential,
                SUM(CASE WHEN converted_order_id IS NOT NULL THEN 1 ELSE 0 END) as converted_leads
            ");
        $range->apply($leadQuery, 'created_at');
        $leadStats = $leadQuery->first();

        $productQuery = Product::query()
            ->selectRaw("
                COUNT(*) as total_products,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_products
            ");
        $range->apply($productQuery, 'created_at');
        $productStats = $productQuery->first();

        $inventoryQuery = Inventory::query()
            ->selectRaw('
                SUM(CASE WHEN (quantity - reserved_quantity) <= low_stock_threshold THEN 1 ELSE 0 END) as low_stock_products,
                SUM(CASE WHEN (quantity - reserved_quantity) <= 0 THEN 1 ELSE 0 END) as out_of_stock_products
            ');
        $range->apply($inventoryQuery, 'updated_at');
        $inventoryStats = $inventoryQuery->first();

        $reviewQuery = ProductReview::query()
            ->selectRaw('
                COUNT(*) as total_reviews,
                SUM(CASE WHEN is_approved = 0 THEN 1 ELSE 0 END) as pending_reviews,
                COALESCE(AVG(rating), 0) as avg_rating,
                SUM(CASE WHEN is_verified_purchase = 1 THEN 1 ELSE 0 END) as verified_reviews
            ');
        $range->apply($reviewQuery, 'created_at');
        $reviewStats = $reviewQuery->first();

        $customersQuery = DB::table('role_user')
            ->join('roles', 'roles.id', '=', 'role_user.role_id')
            ->join('users', 'users.id', '=', 'role_user.user_id')
            ->where('roles.slug', 'customer');
        $range->apply($customersQuery, 'users.created_at');
        $totalCustomers = (int) $customersQuery->count();

        $repeatQuery = DB::table('orders')
            ->select('user_id')
            ->whereNotNull('user_id')
            ->groupBy('user_id')
            ->havingRaw('COUNT(*) > 1');
        $range->apply($repeatQuery, 'created_at');
        $repeatCustomers = (int) $repeatQuery->get()->count();

        $unreadMessagesQuery = ContactMessage::query()->unread();
        $range->apply($unreadMessagesQuery, 'created_at');

        $aiActionsQuery = AiActionLog::query();
        $range->apply($aiActionsQuery, 'created_at');

        $aiProvidersQuery = AiProviderLog::query();
        $range->apply($aiProvidersQuery, 'created_at');

        $recentOrdersQuery = Order::query()
            ->select(['id', 'order_number', 'customer_name', 'customer_phone', 'status', 'payment_status', 'payment_method', 'grand_total', 'created_at'])
            ->latest('id')
            ->limit(8);
        $range->apply($recentOrdersQuery, 'created_at');

        if ($range->isActive()) {
            $topProductsQuery = DB::table('order_items')
                ->join('orders', 'orders.id', '=', 'order_items.order_id')
                ->join('products', 'products.id', '=', 'order_items.product_id')
                ->whereNotIn('orders.status', ['cancelled', 'refunded'])
                ->groupBy('products.id', 'products.name', 'products.slug', 'products.sku', 'products.price', 'products.sale_price')
                ->selectRaw('products.id, products.name, products.slug, products.sku, products.price, products.sale_price, COALESCE(SUM(order_items.quantity), 0) as sales_count')
                ->orderByDesc('sales_count')
                ->limit(5);
            $range->apply($topProductsQuery, 'orders.created_at');
            $topProducts = $topProductsQuery->get();
        } else {
            $topProducts = Product::query()
                ->select(['id', 'name', 'slug', 'sku', 'price', 'sale_price', 'sales_count'])
                ->orderByDesc('sales_count')
                ->limit(5)
                ->get();
        }

        return [
            'stats' => [
                'total_sales' => (float) ($orderStats->total_sales ?? 0),
                'today_sales' => (float) ($orderStats->today_sales ?? 0),
                'paid_sales' => (float) ($orderStats->paid_sales ?? 0),
                'unpaid_sales' => (float) ($orderStats->unpaid_sales ?? 0),
                'pending_valuation' => (float) ($orderStats->pending_valuation ?? 0),
                'processing_valuation' => (float) ($orderStats->processing_valuation ?? 0),
                'shipped_valuation' => (float) ($orderStats->shipped_valuation ?? 0),
                'delivered_valuation' => (float) ($orderStats->delivered_valuation ?? 0),
                'cancelled_valuation' => (float) ($orderStats->cancelled_valuation ?? 0),
                'total_discounts' => (float) ($orderStats->total_discounts ?? 0),
                'total_orders' => (int) ($orderStats->total_orders ?? 0),
                'today_orders' => (int) ($orderStats->today_orders ?? 0),
                'paid_orders' => (int) ($orderStats->paid_orders ?? 0),
                'unpaid_orders' => (int) ($orderStats->unpaid_orders ?? 0),
                'cod_orders' => (int) ($orderStats->cod_orders ?? 0),
                'discounted_orders' => (int) ($orderStats->discounted_orders ?? 0),
                'pending_orders' => (int) ($orderStats->pending_orders ?? 0),
                'confirmed_orders' => (int) ($orderStats->confirmed_orders ?? 0),
                'processing_orders' => (int) ($orderStats->processing_orders ?? 0),
                'shipped_orders' => (int) ($orderStats->shipped_orders ?? 0),
                'completed_orders' => (int) ($orderStats->completed_orders ?? 0),
                'cancelled_orders' => (int) ($orderStats->cancelled_orders ?? 0),
                'refunded_orders' => (int) ($orderStats->refunded_orders ?? 0),
                'followup_orders' => (int) ($orderStats->followup_orders ?? 0),
                'total_customers' => $totalCustomers,
                'repeat_customers' => $repeatCustomers,
                'total_products' => (int) ($productStats->total_products ?? 0),
                'active_products' => (int) ($productStats->active_products ?? 0),
                'low_stock_products' => (int) ($inventoryStats->low_stock_products ?? 0),
                'out_of_stock_products' => (int) ($inventoryStats->out_of_stock_products ?? 0),
                'pending_leads' => (int) ($leadStats->pending_leads ?? 0),
                'leads_potential' => (float) ($leadStats->leads_potential ?? 0),
                'converted_leads' => (int) ($leadStats->converted_leads ?? 0),
                'total_reviews' => (int) ($reviewStats->total_reviews ?? 0),
                'pending_reviews' => (int) ($reviewStats->pending_reviews ?? 0),
                'avg_rating' => round((float) ($reviewStats->avg_rating ?? 0), 1),
                'verified_reviews' => (int) ($reviewStats->verified_reviews ?? 0),
                'unread_messages' => $unreadMessagesQuery->count(),
                'active_coupons' => Coupon::query()->where('is_active', true)->count(),
            ],
            'recent_orders' => $recentOrdersQuery->get(),
            'top_products' => $topProducts,
            'ai_summary' => [
                'total_actions' => $aiActionsQuery->count(),
                'provider_calls' => $aiProvidersQuery->count(),
            ],
            'generated_at' => now()->format('h:i A'),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getOrdersIndexData(
        string $search,
        string $status,
        string $paymentMethod,
        string $paymentStatus,
        string $courier,
        int $perPage,
        ?AdminDateRange $range = null,
    ): array {
        $range ??= new AdminDateRange();

        $ordersQuery = Order::query()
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
                'shipment:shipments.id,shipments.order_id,shipments.courier_name,shipments.tracking_number,shipments.status,shipments.shipped_at,shipments.delivered_at',
                'shippingMethod:id,name',
                'items:id,order_id,product_id,product_variant_id,product_name,sku,variant_name,unit_price,quantity,line_total',
                'addresses:id,order_id,type,recipient_name,phone,address_line_1,area,city,district',
            ]);

        $range->apply($ordersQuery, 'created_at');

        $orders = $ordersQuery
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

        return [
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
            'couriers' => self::COURIERS,
            'validTransitions' => Order::VALID_TRANSITIONS,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     *
     * @throws Throwable
     */
    public function assignCourier(Order $order, array $data, User $actor, Request $request): array
    {
        DB::beginTransaction();

        try {
            $dispatch = $this->courierService->dispatchParcel(
                $order,
                trim((string) $data['courier_name']),
                $data['tracking_number'] ?? null
            );
            $tracking = $dispatch['tracking_number'];
            $markShipped = (bool) ($data['mark_shipped'] ?? false);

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
                    $actor,
                    "Assigned to {$dispatch['courier_name']} ({$tracking})"
                );
            }

            $this->audit->log(
                'order.courier_assigned',
                $actor,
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

            return $dispatch;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function getEditOrderData(Order $order): array
    {
        $order->loadMissing([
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

        return [
            'order' => $order,
            'customerOrders' => $customerOrders,
            'fraudSummary' => $this->fraudCheckService->checkPhone((string) $order->customer_phone),
            'couriers' => self::COURIERS,
            'validTransitions' => Order::VALID_TRANSITIONS,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function searchOrderProducts(string $q): array
    {
        $products = Product::query()
            ->select(['id', 'name', 'sku', 'price', 'sale_price'])
            ->active()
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

        return $results;
    }

    /**
     * @throws Throwable
     */
    public function updatePaymentStatus(Order $order, string $paymentStatus, User $actor, Request $request): void
    {
        DB::beginTransaction();

        try {
            $oldPaymentStatus = $order->payment_status;
            $order->update(['payment_status' => $paymentStatus]);

            $this->audit->log(
                'order.payment_status_updated',
                $actor,
                $order,
                ['payment_status' => $oldPaymentStatus],
                ['payment_status' => $paymentStatus, 'order_number' => $order->order_number],
                $request,
            );

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{updated_count: int, skipped_count: int}
     *
     * @throws Throwable
     */
    public function bulkUpdateOrders(array $data, User $actor, Request $request): array
    {
        $orderIds = array_values(array_unique(array_map('intval', $data['order_ids'])));
        $action = (string) $data['action'];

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
                    ->update(['payment_status' => $data['payment_status']]);
            } elseif ($action === 'status') {
                $targetStatus = (string) $data['status'];
                foreach ($orders as $order) {
                    if ($order->status === $targetStatus) {
                        continue;
                    }
                    if ($order->canTransitionTo($targetStatus)) {
                        $this->orderService->transitionStatus($order, $targetStatus, $actor, 'Bulk status update');
                        $updatedCount++;
                    } else {
                        $skippedCount++;
                    }
                }
            } elseif ($action === 'courier') {
                $courierName = trim((string) $data['courier_name']);
                $markShipped = (bool) ($data['mark_shipped'] ?? false);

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
                            $actor,
                            "Bulk assigned to {$courierName} ({$tracking})"
                        );
                    }
                    $updatedCount++;
                }
            }

            $this->audit->log(
                'order.bulk_updated',
                $actor,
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

            return [
                'updated_count' => $updatedCount,
                'skipped_count' => $skippedCount,
            ];
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<int, int>  $ids
     * @return Collection<int, Order>
     */
    public function getBulkInvoiceOrders(array $ids): Collection
    {
        return Order::query()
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
    }

    /**
     * @return array{actionLogs: LengthAwarePaginator, providerLogs: LengthAwarePaginator}
     */
    public function getAiLogs(string $tab, string $search, string $status, int $perPage, ?AdminDateRange $range = null): array
    {
        $range ??= new AdminDateRange();

        $actionLogsQuery = AiActionLog::query()
            ->select(['id', 'ai_conversation_id', 'user_id', 'intent', 'status', 'result_summary', 'created_at'])
            ->when($tab === 'actions' && $search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('intent', 'like', "%{$search}%")
                        ->orWhere('result_summary', 'like', "%{$search}%");
                });
            })
            ->when($tab === 'actions' && $status !== '', fn ($q) => $q->where('status', $status));
        $range->apply($actionLogsQuery, 'created_at');

        $actionLogs = $actionLogsQuery
            ->latest('id')
            ->paginate($perPage, ['*'], 'actions_page')
            ->withQueryString();

        $providerLogsQuery = AiProviderLog::query()
            ->select(['id', 'provider', 'model', 'prompt_version', 'latency_ms', 'tokens_used', 'status', 'error_message', 'created_at'])
            ->when($tab === 'providers' && $search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('provider', 'like', "%{$search}%")
                        ->orWhere('model', 'like', "%{$search}%")
                        ->orWhere('error_message', 'like', "%{$search}%");
                });
            })
            ->when($tab === 'providers' && $status !== '', fn ($q) => $q->where('status', $status));
        $range->apply($providerLogsQuery, 'created_at');

        $providerLogs = $providerLogsQuery
            ->latest('id')
            ->paginate($perPage, ['*'], 'providers_page')
            ->withQueryString();

        return [
            'actionLogs' => $actionLogs,
            'providerLogs' => $providerLogs,
        ];
    }
}
