<?php

namespace App\Services\Admin;

use App\Models\AiActionLog;
use App\Models\AiProviderLog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\Shipment;
use App\Models\User;
use App\Services\AuditService;
use App\Services\CourierService;
use App\Services\FraudCheckService;
use App\Services\OrderService;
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
    public function getMetrics(): array
    {
        return Cache::remember('admin.dashboard.metrics', 60, function (): array {
            $orderStats = Order::query()
                ->selectRaw("
                    COALESCE(SUM(CASE WHEN status NOT IN ('cancelled', 'refunded') THEN grand_total ELSE 0 END), 0) as total_sales,
                    COUNT(*) as total_orders,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_orders,
                    SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as completed_orders,
                    SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_orders
                ")
                ->first();

            return [
                'stats' => [
                    'total_sales' => (float) ($orderStats->total_sales ?? 0),
                    'total_orders' => (int) ($orderStats->total_orders ?? 0),
                    'pending_orders' => (int) ($orderStats->pending_orders ?? 0),
                    'completed_orders' => (int) ($orderStats->completed_orders ?? 0),
                    'cancelled_orders' => (int) ($orderStats->cancelled_orders ?? 0),
                    'total_customers' => User::query()->whereHas('roles', fn ($q) => $q->where('slug', 'customer'))->count(),
                    'total_products' => Product::query()->count(),
                    'low_stock_products' => Inventory::query()->lowStock()->count(),
                ],
                'recent_orders' => Order::query()
                    ->select(['id', 'order_number', 'customer_name', 'status', 'payment_status', 'grand_total', 'created_at'])
                    ->latest('id')
                    ->limit(8)
                    ->get(),
                'top_products' => Product::query()
                    ->select(['id', 'name', 'sku', 'price', 'sale_price', 'sales_count'])
                    ->orderByDesc('sales_count')
                    ->limit(5)
                    ->get(),
                'ai_summary' => [
                    'total_actions' => AiActionLog::query()->count(),
                    'provider_calls' => AiProviderLog::query()->count(),
                ],
            ];
        });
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
    ): array {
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
    public function getAiLogs(string $tab, string $search, string $status, int $perPage): array
    {
        $actionLogs = AiActionLog::query()
            ->select(['id', 'ai_conversation_id', 'user_id', 'intent', 'status', 'result_summary', 'created_at'])
            ->when($tab === 'actions' && $search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('intent', 'like', "%{$search}%")
                        ->orWhere('result_summary', 'like', "%{$search}%");
                });
            })
            ->when($tab === 'actions' && $status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage, ['*'], 'actions_page')
            ->withQueryString();

        $providerLogs = AiProviderLog::query()
            ->select(['id', 'provider', 'model', 'prompt_version', 'latency_ms', 'tokens_used', 'status', 'error_message', 'created_at'])
            ->when($tab === 'providers' && $search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('provider', 'like', "%{$search}%")
                        ->orWhere('model', 'like', "%{$search}%")
                        ->orWhere('error_message', 'like', "%{$search}%");
                });
            })
            ->when($tab === 'providers' && $status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage, ['*'], 'providers_page')
            ->withQueryString();

        return [
            'actionLogs' => $actionLogs,
            'providerLogs' => $providerLogs,
        ];
    }
}
