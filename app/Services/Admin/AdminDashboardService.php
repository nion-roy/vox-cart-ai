<?php

namespace App\Services\Admin;

use App\Models\AiActionLog;
use App\Models\AiProviderLog;
use App\Models\Inventory;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

class AdminDashboardService
{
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
}
