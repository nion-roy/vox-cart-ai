<?php

namespace App\Repositories\Contracts;

use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface AdminProductRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginateForAdmin(array $filters, int $perPage = 10): LengthAwarePaginator;

    /**
     * @param  array<int, int>  $productIds
     * @return array<int, array<string, float|int>>
     */
    public function getProfitLossStatsForProducts(array $productIds, ?string $dateFrom = null, ?string $dateTo = null): array;

    public function getGlobalSummaryMetrics(): array;

    public function findWithDetails(int $productId): ?Product;

    /**
     * @return Collection<int, \App\Models\StockMovement>
     */
    public function getStockMovementsForProduct(int $productId, int $limit = 50): Collection;

    /**
     * @return array<string, mixed>
     */
    public function getProductFinancialBreakdown(Product $product): array;
}
