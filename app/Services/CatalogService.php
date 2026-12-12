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
            'featuredProducts' => $this->catalog->getFeaturedProducts(8),
            'trendingProducts' => $this->catalog->getTrendingProducts(8),
            'newArrivals' => $this->catalog->getNewArrivals(8),
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function search(array $filters, int $perPage = 16): LengthAwarePaginator
    {
        return $this->catalog->searchProducts($filters, $perPage);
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
        return $this->catalog->getRelatedProducts($product, $limit);
    }

    public function clearCatalogCache(): void
    {
        Cache::forget('catalog.featured_categories');
        Cache::forget('catalog.categories');
        Cache::forget('catalog.brands');
    }
}
