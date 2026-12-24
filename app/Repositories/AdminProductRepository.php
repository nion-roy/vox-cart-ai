<?php

namespace App\Repositories;

use App\Models\Inventory;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\StockMovement;
use App\Repositories\Contracts\AdminProductRepositoryInterface;
use App\Support\AdminDateRange;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class AdminProductRepository implements AdminProductRepositoryInterface
{
    public function paginateForAdmin(array $filters, int $perPage = 10): LengthAwarePaginator
    {
        $search = trim((string) ($filters['search'] ?? ''));
        $categoryId = trim((string) ($filters['category_id'] ?? ''));
        $brandId = trim((string) ($filters['brand_id'] ?? ''));
        $status = trim((string) ($filters['status'] ?? ''));
        $productType = trim((string) ($filters['product_type'] ?? ''));
        $preorder = trim((string) ($filters['preorder'] ?? ''));
        $stockStatus = trim((string) ($filters['stock_status'] ?? ''));
        $range = new AdminDateRange($filters['date_from'] ?? null, $filters['date_to'] ?? null);

        $query = Product::query()
            ->select([
                'id',
                'category_id',
                'brand_id',
                'name',
                'slug',
                'sku',
                'barcode',
                'product_type',
                'price',
                'sale_price',
                'cost_price',
                'status',
                'is_featured',
                'is_trending',
                'is_preorder',
                'preorder_price',
                'preorder_limit',
                'preorder_release_date',
                'sales_count',
                'views_count',
                'created_at',
            ])
            ->with([
                'category:id,name',
                'brand:id,name',
                'images:id,product_id,url,media_type,is_primary',
                'variants:id,product_id,name,sku,price,sale_price,cost_price,is_active,is_preorder,preorder_limit',
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity,sold_quantity,low_stock_threshold',
            ])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhereHas('variants', fn (Builder $vq) => $vq->where('sku', 'like', "%{$search}%")->orWhere('name', 'like', "%{$search}%"));
                });
            })
            ->when($categoryId !== '', fn (Builder $q) => $q->where('category_id', (int) $categoryId))
            ->when($brandId !== '', fn (Builder $q) => $q->where('brand_id', (int) $brandId))
            ->when($status !== '', fn (Builder $q) => $q->where('status', $status))
            ->when($productType !== '', fn (Builder $q) => $q->ofType($productType))
            ->when($preorder === '1', fn (Builder $q) => $q->preorder())
            ->when($preorder === '0', fn (Builder $q) => $q->where('is_preorder', false))
            ->when($stockStatus === 'low', function (Builder $q): void {
                $q->whereHas('inventories', fn (Builder $iq) => $iq->lowStock()->whereRaw('(quantity - reserved_quantity) > 0'));
            })
            ->when($stockStatus === 'out', function (Builder $q): void {
                $q->whereDoesntHave('inventories', fn (Builder $iq) => $iq->whereRaw('(quantity - reserved_quantity) > 0'));
            })
            ->when($stockStatus === 'in_stock', function (Builder $q): void {
                $q->inStock();
            });

        $range->apply($query, 'created_at');

        return $query
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getProfitLossStatsForProducts(array $productIds, ?string $dateFrom = null, ?string $dateTo = null): array
    {
        if ($productIds === []) {
            return [];
        }

        $range = new AdminDateRange($dateFrom, $dateTo);

        $salesQuery = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->join('products', 'products.id', '=', 'order_items.product_id')
            ->leftJoin('product_variants', 'product_variants.id', '=', 'order_items.product_variant_id')
            ->whereIn('order_items.product_id', $productIds)
            ->whereNotIn('orders.status', ['cancelled', 'returned', 'refunded'])
            ->groupBy('order_items.product_id')
            ->selectRaw('
                order_items.product_id as product_id,
                COALESCE(SUM(order_items.quantity), 0) as units_sold,
                COALESCE(SUM(order_items.line_total), 0) as revenue,
                COALESCE(SUM(order_items.quantity * COALESCE(product_variants.cost_price, products.cost_price, 0)), 0) as cogs
            ');
        $range->apply($salesQuery, 'orders.created_at');
        $salesRows = $salesQuery->get()->keyBy('product_id');

        $lossQuery = StockMovement::query()
            ->join('inventories', 'inventories.id', '=', 'stock_movements.inventory_id')
            ->join('products', 'products.id', '=', 'inventories.product_id')
            ->leftJoin('product_variants', 'product_variants.id', '=', 'inventories.product_variant_id')
            ->whereIn('inventories.product_id', $productIds)
            ->whereIn('stock_movements.type', ['damage', 'loss'])
            ->groupBy('inventories.product_id')
            ->selectRaw('
                inventories.product_id as product_id,
                COALESCE(SUM(ABS(stock_movements.quantity_delta)), 0) as loss_units,
                COALESCE(SUM(COALESCE(stock_movements.total_cost, ABS(stock_movements.quantity_delta) * COALESCE(stock_movements.unit_cost, product_variants.cost_price, products.cost_price, 0))), 0) as loss_cost
            ');
        $range->apply($lossQuery, 'stock_movements.created_at');
        $lossRows = $lossQuery->get()
            ->keyBy('product_id');

        $result = [];
        foreach ($productIds as $id) {
            $sales = $salesRows->get($id);
            $loss = $lossRows->get($id);

            $revenue = (float) ($sales->revenue ?? 0);
            $cogs = (float) ($sales->cogs ?? 0);
            $lossCost = (float) ($loss->loss_cost ?? 0);
            $netProfit = $revenue - $cogs - $lossCost;

            $result[$id] = [
                'units_sold' => (int) ($sales->units_sold ?? 0),
                'revenue' => round($revenue, 2),
                'cogs' => round($cogs, 2),
                'loss_units' => (int) ($loss->loss_units ?? 0),
                'loss_cost' => round($lossCost, 2),
                'net_profit' => round($netProfit, 2),
            ];
        }

        return $result;
    }

    public function getGlobalSummaryMetrics(): array
    {
        return Cache::remember('admin.products.global_summary', 120, function (): array {
            $productCounts = Product::query()
                ->selectRaw("
                    COUNT(*) as total_products,
                    SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_products,
                    SUM(CASE WHEN is_preorder = 1 THEN 1 ELSE 0 END) as preorder_products,
                    SUM(CASE WHEN product_type = 'variable' THEN 1 ELSE 0 END) as variable_products
                ")
                ->first();

            $lowStockCount = Inventory::query()->lowStock()->count();

            $stockValuation = Inventory::query()
                ->join('products', 'products.id', '=', 'inventories.product_id')
                ->leftJoin('product_variants', 'product_variants.id', '=', 'inventories.product_variant_id')
                ->whereNull('products.deleted_at')
                ->selectRaw('
                    COALESCE(SUM(GREATEST(inventories.quantity - inventories.reserved_quantity, 0)), 0) as total_available_units,
                    COALESCE(SUM(inventories.quantity * COALESCE(product_variants.cost_price, products.cost_price, 0)), 0) as total_cost_value,
                    COALESCE(SUM(inventories.quantity * COALESCE(NULLIF(product_variants.sale_price, 0), product_variants.price, NULLIF(products.sale_price, 0), products.price, 0)), 0) as total_retail_value
                ')
                ->first();

            $salesTotals = OrderItem::query()
                ->join('orders', 'orders.id', '=', 'order_items.order_id')
                ->join('products', 'products.id', '=', 'order_items.product_id')
                ->leftJoin('product_variants', 'product_variants.id', '=', 'order_items.product_variant_id')
                ->whereNotIn('orders.status', ['cancelled', 'returned', 'refunded'])
                ->selectRaw('
                    COALESCE(SUM(order_items.line_total), 0) as total_revenue,
                    COALESCE(SUM(order_items.quantity * COALESCE(product_variants.cost_price, products.cost_price, 0)), 0) as total_cogs
                ')
                ->first();

            $lossTotals = StockMovement::query()
                ->join('inventories', 'inventories.id', '=', 'stock_movements.inventory_id')
                ->join('products', 'products.id', '=', 'inventories.product_id')
                ->leftJoin('product_variants', 'product_variants.id', '=', 'inventories.product_variant_id')
                ->whereIn('stock_movements.type', ['damage', 'loss'])
                ->selectRaw('
                    COALESCE(SUM(COALESCE(stock_movements.total_cost, ABS(stock_movements.quantity_delta) * COALESCE(stock_movements.unit_cost, product_variants.cost_price, products.cost_price, 0))), 0) as total_loss_cost
                ')
                ->first();

            $totalRevenue = (float) ($salesTotals->total_revenue ?? 0);
            $totalCogs = (float) ($salesTotals->total_cogs ?? 0);
            $totalLossCost = (float) ($lossTotals->total_loss_cost ?? 0);

            return [
                'total_products' => (int) ($productCounts->total_products ?? 0),
                'active_products' => (int) ($productCounts->active_products ?? 0),
                'preorder_products' => (int) ($productCounts->preorder_products ?? 0),
                'variable_products' => (int) ($productCounts->variable_products ?? 0),
                'low_stock_alerts' => (int) $lowStockCount,
                'total_available_units' => (int) ($stockValuation->total_available_units ?? 0),
                'total_cost_value' => round((float) ($stockValuation->total_cost_value ?? 0), 2),
                'total_retail_value' => round((float) ($stockValuation->total_retail_value ?? 0), 2),
                'total_revenue' => round($totalRevenue, 2),
                'total_cogs' => round($totalCogs, 2),
                'total_loss_cost' => round($totalLossCost, 2),
                'net_profit' => round($totalRevenue - $totalCogs - $totalLossCost, 2),
            ];
        });
    }

    public function findWithDetails(int $productId): ?Product
    {
        return Product::query()
            ->select([
                'id',
                'category_id',
                'brand_id',
                'name',
                'slug',
                'sku',
                'barcode',
                'product_type',
                'short_description',
                'description',
                'specifications',
                'price',
                'sale_price',
                'cost_price',
                'status',
                'is_featured',
                'is_trending',
                'is_preorder',
                'preorder_price',
                'preorder_limit',
                'preorder_release_date',
                'preorder_note',
                'views_count',
                'meta_title',
                'meta_description',
            ])
            ->with([
                'category:id,name',
                'brand:id,name',
                'images:id,product_id,url,media_type,is_primary,sort_order',
                'variants' => fn ($q) => $q->select([
                    'id',
                    'product_id',
                    'sku',
                    'barcode',
                    'name',
                    'price',
                    'sale_price',
                    'cost_price',
                    'attributes',
                    'is_active',
                    'is_preorder',
                    'preorder_limit',
                ])->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity,sold_quantity,low_stock_threshold')->orderBy('id'),
                'inventory:id,product_id,product_variant_id,quantity,reserved_quantity,sold_quantity,low_stock_threshold',
            ])
            ->find($productId);
    }

    public function getStockMovementsForProduct(int $productId, int $limit = 50): Collection
    {
        $inventoryIds = Inventory::query()
            ->where('product_id', $productId)
            ->pluck('id');

        if ($inventoryIds->isEmpty()) {
            return new Collection();
        }

        return StockMovement::query()
            ->select([
                'id',
                'inventory_id',
                'user_id',
                'type',
                'quantity_delta',
                'quantity_after',
                'unit_cost',
                'total_cost',
                'reference_type',
                'reference_id',
                'reason',
                'created_at',
            ])
            ->with([
                'user:id,name',
                'inventory:id,product_id,product_variant_id',
                'inventory.variant:id,name,sku',
            ])
            ->whereIn('inventory_id', $inventoryIds)
            ->latest('id')
            ->limit($limit)
            ->get();
    }

    public function getProductFinancialBreakdown(Product $product): array
    {
        $salesRows = OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->leftJoin('product_variants', 'product_variants.id', '=', 'order_items.product_variant_id')
            ->where('order_items.product_id', $product->id)
            ->groupBy('order_items.product_variant_id')
            ->selectRaw("
                order_items.product_variant_id as variant_id,
                COALESCE(SUM(CASE WHEN orders.status NOT IN ('cancelled', 'returned', 'refunded') THEN order_items.quantity ELSE 0 END), 0) as units_sold,
                COALESCE(SUM(CASE WHEN orders.status NOT IN ('cancelled', 'returned', 'refunded') THEN order_items.line_total ELSE 0 END), 0) as revenue,
                COALESCE(SUM(CASE WHEN orders.status NOT IN ('cancelled', 'returned', 'refunded') THEN order_items.quantity * COALESCE(product_variants.cost_price, ?) ELSE 0 END), 0) as cogs,
                COALESCE(SUM(CASE WHEN orders.status IN ('cancelled', 'returned', 'refunded') THEN order_items.quantity ELSE 0 END), 0) as returned_units,
                COALESCE(SUM(CASE WHEN orders.status IN ('cancelled', 'returned', 'refunded') THEN order_items.line_total ELSE 0 END), 0) as returned_amount
            ", [(float) $product->cost_price])
            ->get();

        $lossRows = StockMovement::query()
            ->join('inventories', 'inventories.id', '=', 'stock_movements.inventory_id')
            ->leftJoin('product_variants', 'product_variants.id', '=', 'inventories.product_variant_id')
            ->where('inventories.product_id', $product->id)
            ->whereIn('stock_movements.type', ['damage', 'loss'])
            ->groupBy('inventories.product_variant_id')
            ->selectRaw('
                inventories.product_variant_id as variant_id,
                COALESCE(SUM(ABS(stock_movements.quantity_delta)), 0) as loss_units,
                COALESCE(SUM(COALESCE(stock_movements.total_cost, ABS(stock_movements.quantity_delta) * COALESCE(stock_movements.unit_cost, product_variants.cost_price, ?))), 0) as loss_cost
            ', [(float) $product->cost_price])
            ->get()
            ->keyBy(fn ($row) => $row->variant_id === null ? 'single' : (string) $row->variant_id);

        $restockRows = StockMovement::query()
            ->join('inventories', 'inventories.id', '=', 'stock_movements.inventory_id')
            ->where('inventories.product_id', $product->id)
            ->whereIn('stock_movements.type', ['restock', 'initial'])
            ->selectRaw('
                COALESCE(SUM(stock_movements.quantity_delta), 0) as total_restocked_units,
                COALESCE(SUM(stock_movements.total_cost), 0) as total_purchase_cost
            ')
            ->first();

        $totalRevenue = 0.0;
        $totalCogs = 0.0;
        $totalUnitsSold = 0;
        $totalReturnedUnits = 0;
        $totalReturnedAmount = 0.0;
        $byVariant = [];

        foreach ($salesRows as $row) {
            $key = $row->variant_id === null ? 'single' : (string) $row->variant_id;
            $rev = (float) $row->revenue;
            $cogs = (float) $row->cogs;
            $loss = $lossRows->get($key);
            $lossCost = (float) ($loss->loss_cost ?? 0);

            $totalRevenue += $rev;
            $totalCogs += $cogs;
            $totalUnitsSold += (int) $row->units_sold;
            $totalReturnedUnits += (int) $row->returned_units;
            $totalReturnedAmount += (float) $row->returned_amount;

            $byVariant[$key] = [
                'units_sold' => (int) $row->units_sold,
                'revenue' => round($rev, 2),
                'cogs' => round($cogs, 2),
                'returned_units' => (int) $row->returned_units,
                'returned_amount' => round((float) $row->returned_amount, 2),
                'loss_units' => (int) ($loss->loss_units ?? 0),
                'loss_cost' => round($lossCost, 2),
                'net_profit' => round($rev - $cogs - $lossCost, 2),
            ];
        }

        // Include variants that only had stock losses and no sales yet
        foreach ($lossRows as $key => $loss) {
            if (! isset($byVariant[$key])) {
                $lossCost = (float) $loss->loss_cost;
                $byVariant[$key] = [
                    'units_sold' => 0,
                    'revenue' => 0.0,
                    'cogs' => 0.0,
                    'returned_units' => 0,
                    'returned_amount' => 0.0,
                    'loss_units' => (int) $loss->loss_units,
                    'loss_cost' => round($lossCost, 2),
                    'net_profit' => round(-$lossCost, 2),
                ];
            }
        }

        $totalLossUnits = (int) $lossRows->sum('loss_units');
        $totalLossCost = (float) $lossRows->sum('loss_cost');
        $grossProfit = $totalRevenue - $totalCogs;
        $netProfit = $grossProfit - $totalLossCost;

        // Current stock valuation
        $inventoryCostValue = 0.0;
        $inventoryRetailValue = 0.0;
        $totalStock = 0;
        $totalReserved = 0;

        if ($product->product_type === 'variable' && $product->variants->isNotEmpty()) {
            foreach ($product->variants as $variant) {
                $qty = (int) ($variant->inventory?->quantity ?? 0);
                $reserved = (int) ($variant->inventory?->reserved_quantity ?? 0);
                $totalStock += $qty;
                $totalReserved += $reserved;
                $inventoryCostValue += $qty * (float) $variant->cost_price;
                $inventoryRetailValue += $qty * $variant->effective_price;
            }
        } else {
            $qty = (int) ($product->inventory?->quantity ?? 0);
            $reserved = (int) ($product->inventory?->reserved_quantity ?? 0);
            $totalStock = $qty;
            $totalReserved = $reserved;
            $inventoryCostValue = $qty * (float) $product->cost_price;
            $inventoryRetailValue = $qty * $product->effective_price;
        }

        return [
            'units_sold' => $totalUnitsSold,
            'revenue' => round($totalRevenue, 2),
            'cogs' => round($totalCogs, 2),
            'gross_profit' => round($grossProfit, 2),
            'loss_units' => $totalLossUnits,
            'loss_cost' => round($totalLossCost, 2),
            'net_profit' => round($netProfit, 2),
            'profit_margin_percent' => $totalRevenue > 0 ? round(($netProfit / $totalRevenue) * 100, 2) : 0.0,
            'returned_units' => $totalReturnedUnits,
            'returned_amount' => round($totalReturnedAmount, 2),
            'total_restocked_units' => (int) ($restockRows->total_restocked_units ?? 0),
            'total_purchase_cost' => round((float) ($restockRows->total_purchase_cost ?? 0), 2),
            'total_stock' => $totalStock,
            'available_stock' => max(0, $totalStock - $totalReserved),
            'reserved_stock' => $totalReserved,
            'inventory_cost_value' => round($inventoryCostValue, 2),
            'inventory_retail_value' => round($inventoryRetailValue, 2),
            'potential_inventory_profit' => round($inventoryRetailValue - $inventoryCostValue, 2),
            'by_variant' => $byVariant,
        ];
    }
}
