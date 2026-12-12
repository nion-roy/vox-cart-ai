<?php

namespace App\Repositories;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class CatalogRepository implements CatalogRepositoryInterface
{
    private const PRODUCT_COLUMNS = [
        'id',
        'category_id',
        'brand_id',
        'name',
        'slug',
        'sku',
        'short_description',
        'price',
        'sale_price',
        'status',
        'is_featured',
        'is_trending',
        'rating_avg',
        'reviews_count',
        'sales_count',
        'created_at',
    ];

    public function getActiveCategories(bool $featuredOnly = false): Collection
    {
        $query = Category::query()
            ->select(['id', 'parent_id', 'name', 'slug', 'image_url', 'sort_order', 'is_featured'])
            ->active()
            ->withCount(['products' => fn (Builder $q) => $q->active()])
            ->orderBy('sort_order')
            ->orderBy('name');

        if ($featuredOnly) {
            $query->featured();
        }

        return $query->get();
    }

    public function getActiveBrands(): Collection
    {
        return Brand::query()
            ->select(['id', 'name', 'slug', 'logo_url'])
            ->active()
            ->orderBy('name')
            ->get();
    }

    public function searchProducts(array $filters, int $perPage = 16): LengthAwarePaginator
    {
        $query = Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
            ]);

        if (! empty($filters['q'])) {
            $query->search((string) $filters['q']);
        }

        if (! empty($filters['category'])) {
            $categorySlug = (string) $filters['category'];
            $query->whereHas('category', fn (Builder $q) => $q->where('slug', $categorySlug));
        }

        if (! empty($filters['brand'])) {
            $brandSlug = (string) $filters['brand'];
            $query->whereHas('brand', fn (Builder $q) => $q->where('slug', $brandSlug));
        }

        if (isset($filters['min_price']) && is_numeric($filters['min_price'])) {
            $query->whereRaw('COALESCE(sale_price, price) >= ?', [(float) $filters['min_price']]);
        }

        if (isset($filters['max_price']) && is_numeric($filters['max_price'])) {
            $query->whereRaw('COALESCE(sale_price, price) <= ?', [(float) $filters['max_price']]);
        }

        if (! empty($filters['in_stock'])) {
            $query->inStock();
        }

        if (! empty($filters['featured'])) {
            $query->featured();
        }

        if (isset($filters['min_rating']) && is_numeric($filters['min_rating'])) {
            $query->where('rating_avg', '>=', (float) $filters['min_rating']);
        }

        $sort = (string) ($filters['sort'] ?? 'relevance');
        match ($sort) {
            'price_asc' => $query->orderByRaw('COALESCE(sale_price, price) ASC'),
            'price_desc' => $query->orderByRaw('COALESCE(sale_price, price) DESC'),
            'rating' => $query->orderByDesc('rating_avg'),
            'popular' => $query->orderByDesc('sales_count'),
            'newest' => $query->orderByDesc('created_at'),
            default => $query->orderByDesc('is_featured')->orderByDesc('sales_count')->orderByDesc('id'),
        };

        return $query->paginate($perPage)->withQueryString();
    }

    public function getFeaturedProducts(int $limit = 8): Collection
    {
        return Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->featured()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
            ])
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }

    public function getTrendingProducts(int $limit = 8): Collection
    {
        return Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->trending()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
            ])
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }

    public function getNewArrivals(int $limit = 8): Collection
    {
        return Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
            ])
            ->latest('id')
            ->limit($limit)
            ->get();
    }

    public function findBySlug(string $slug): ?Product
    {
        return Product::query()
            ->active()
            ->where('slug', $slug)
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'variants' => fn ($q) => $q->active()->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity'),
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
                'reviews' => fn ($q) => $q->where('is_approved', true)->with('user:id,name')->latest()->limit(10),
            ])
            ->first();
    }

    public function findById(int $id): ?Product
    {
        return Product::query()
            ->active()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'variants' => fn ($q) => $q->active()->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity'),
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
            ])
            ->find($id);
    }

    public function getRelatedProducts(Product $product, int $limit = 4): Collection
    {
        return Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->where('id', '!=', $product->id)
            ->when($product->category_id, fn (Builder $q) => $q->where('category_id', $product->category_id))
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,alt_text,is_primary,sort_order',
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
            ])
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }
}
