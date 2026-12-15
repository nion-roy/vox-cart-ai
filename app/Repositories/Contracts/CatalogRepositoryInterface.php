<?php

namespace App\Repositories\Contracts;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface CatalogRepositoryInterface
{
    /**
     * @return Collection<int, Category>
     */
    public function getActiveCategories(bool $featuredOnly = false): Collection;

    /**
     * @return Collection<int, Brand>
     */
    public function getActiveBrands(): Collection;

    /**
     * @param  array<string, mixed>  $filters
     */
    public function searchProducts(array $filters, int $perPage = 16): LengthAwarePaginator;

    /**
     * @param  array<string, mixed>  $filters
     * @return array{items: Collection<int, Product>, total: int}
     */
    public function searchProductsSlice(array $filters, int $offset, int $limit = 5): array;

    /**
     * @return Collection<int, Product>
     */
    public function getFeaturedProducts(int $limit = 8): Collection;

    /**
     * @return Collection<int, Product>
     */
    public function getTrendingProducts(int $limit = 8): Collection;

    /**
     * @return Collection<int, Product>
     */
    public function getNewArrivals(int $limit = 8): Collection;

    public function findBySlug(string $slug): ?Product;

    public function findById(int $id): ?Product;

    /**
     * @return Collection<int, Product>
     */
    public function getRelatedProducts(Product $product, int $limit = 4): Collection;
}
