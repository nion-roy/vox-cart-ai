<?php

namespace App\Services;

use App\Models\Product;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class CatalogService
{
    public function __construct(
        private readonly CatalogRepositoryInterface $catalog,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function getHomeData(): array
    {
        return [
            'featuredCategories' => Cache::remember('catalog.featured_categories', 300, fn () => $this->catalog->getActiveCategories(true)),
            'featuredProducts' => Cache::remember('catalog.featured_products', 300, fn () => $this->catalog->getFeaturedProducts(8)),
            'trendingProducts' => Cache::remember('catalog.trending_products', 300, fn () => $this->catalog->getTrendingProducts(8)),
            'newArrivals' => Cache::remember('catalog.new_arrivals', 300, fn () => $this->catalog->getNewArrivals(8)),
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function search(array $filters, int $perPage = 16): LengthAwarePaginator
    {
        return $this->catalog->searchProducts($filters, $perPage);
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array{items: Collection<int, Product>, total: int}
     */
    public function searchSlice(array $filters, int $offset, int $limit = 5): array
    {
        return $this->catalog->searchProductsSlice($filters, $offset, $limit);
    }

    public function getCategories(): Collection
    {
        return Cache::remember('catalog.categories', 300, fn () => $this->catalog->getActiveCategories());
    }

    public function getBrands(): Collection
    {
        return Cache::remember('catalog.brands', 300, fn () => $this->catalog->getActiveBrands());
    }

    public function getProductBySlug(string $slug): ?Product
    {
        return $this->catalog->findBySlug($slug);
    }

    public function getProductById(int $id): ?Product
    {
        return $this->catalog->findById($id);
    }

    public function getRelated(Product $product, int $limit = 4): Collection
    {
        return Cache::remember(
            "catalog.related.{$product->id}.{$limit}",
            300,
            fn () => $this->catalog->getRelatedProducts($product, $limit)
        );
    }

    public function clearCatalogCache(): void
    {
        Cache::forget('catalog.featured_categories');
        Cache::forget('catalog.featured_products');
        Cache::forget('catalog.trending_products');
        Cache::forget('catalog.new_arrivals');
        Cache::forget('catalog.categories');
        Cache::forget('catalog.brands');
        Cache::forget('catalog.nav_categories');
        Cache::forget('catalog.nav_brands');
        Cache::forget('admin.product_filter_categories');
        Cache::forget('admin.product_filter_brands');
        Cache::forget('ai.store_catalog_context');
        Cache::forget('ai.active_categories_map');
        Cache::forget('ai.active_brands_list');
    }
}
