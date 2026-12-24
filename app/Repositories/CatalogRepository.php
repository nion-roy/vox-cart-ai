<?php

namespace App\Repositories;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class CatalogRepository implements CatalogRepositoryInterface
{
    private const PRODUCT_COLUMNS = [
        'id',
        'category_id',
        'brand_id',
        'name',
        'slug',
        'sku',
        'product_type',
        'short_description',
        'price',
        'sale_price',
        'status',
        'is_featured',
        'is_trending',
        'is_preorder',
        'preorder_price',
        'preorder_release_date',
        'rating_avg',
        'reviews_count',
        'sales_count',
        'views_count',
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

    /**
     * @return array<int|string, mixed>
     */
    private function listRelations(): array
    {
        return [
            'category:id,name,slug',
            'brand:id,name,slug',
            'images:id,product_id,url,media_type,alt_text,is_primary,sort_order',
            'variants' => fn ($q) => $q->select(['id', 'product_id', 'sku', 'name', 'price', 'sale_price', 'attributes', 'is_active'])
                ->active()
                ->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity'),
            'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
        ];
    }

    public function searchProducts(array $filters, int $perPage = 16): LengthAwarePaginator
    {
        return $this->buildSearchQuery($filters)
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array{items: Collection<int, Product>, total: int}
     */
    public function searchProductsSlice(array $filters, int $offset, int $limit = 5): array
    {
        $query = $this->buildSearchQuery($filters);
        $total = (clone $query)->toBase()->getCountForPagination();
        $items = $query->offset(max(0, $offset))->limit($limit)->get();

        return [
            'items' => $items,
            'total' => $total,
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function buildSearchQuery(array $filters): Builder
    {
        $query = Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->with($this->listRelations());

        if (! empty($filters['q'])) {
            $query->search((string) $filters['q']);
        }

        if (! empty($filters['category'])) {
            $categoryMap = Cache::remember(
                'catalog.category_slug_map',
                300,
                fn () => Category::query()->pluck('id', 'slug')->all()
            );
            $categoryId = $categoryMap[(string) $filters['category']] ?? 0;
            $query->where('category_id', $categoryId);
        }

        if (! empty($filters['brand'])) {
            $brandMap = Cache::remember(
                'catalog.brand_slug_map',
                300,
                fn () => Brand::query()->pluck('id', 'slug')->all()
            );
            $brandId = $brandMap[(string) $filters['brand']] ?? 0;
            $query->where('brand_id', $brandId);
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
            'price_asc' => $query->orderByRaw('COALESCE(sale_price, price) ASC')->orderByDesc('id'),
            'price_desc' => $query->orderByRaw('COALESCE(sale_price, price) DESC')->orderByDesc('id'),
            'rating' => $query->orderByDesc('rating_avg')->orderByDesc('id'),
            'popular' => $query->orderByDesc('sales_count')->orderByDesc('id'),
            'newest' => $query->orderByDesc('created_at')->orderByDesc('id'),
            default => $query->orderByDesc('is_featured')->orderByDesc('sales_count')->orderByDesc('id'),
        };

        return $query;
    }

    public function getFeaturedProducts(int $limit = 8): Collection
    {
        return Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->featured()
            ->with($this->listRelations())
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
            ->with($this->listRelations())
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }

    public function getNewArrivals(int $limit = 8): Collection
    {
        return Product::query()
            ->select(self::PRODUCT_COLUMNS)
            ->active()
            ->with($this->listRelations())
            ->latest('id')
            ->limit($limit)
            ->get();
    }

    public function findBySlug(string $slug): ?Product
    {
        return Product::query()
            ->select(array_merge(self::PRODUCT_COLUMNS, ['description', 'specifications', 'meta_title', 'meta_description']))
            ->active()
            ->where('slug', $slug)
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,media_type,alt_text,is_primary,sort_order',
                'variants' => fn ($q) => $q->select(['id', 'product_id', 'sku', 'name', 'price', 'sale_price', 'attributes', 'is_active'])
                    ->active()
                    ->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity'),
                'inventories:id,product_id,product_variant_id,quantity,reserved_quantity',
                'reviews' => fn ($q) => $q->select(['id', 'product_id', 'user_id', 'rating', 'title', 'comment', 'admin_reply', 'replied_at', 'is_verified_purchase', 'created_at'])
                    ->where('is_approved', true)
                    ->with('user:id,name')
                    ->latest('id')
                    ->limit(10),
            ])
            ->first();
    }

    public function findById(int $id): ?Product
    {
        return Product::query()
            ->select(array_merge(self::PRODUCT_COLUMNS, ['description', 'specifications']))
            ->active()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'images:id,product_id,url,media_type,alt_text,is_primary,sort_order',
                'variants' => fn ($q) => $q->select(['id', 'product_id', 'sku', 'name', 'price', 'sale_price', 'attributes', 'is_active'])
                    ->active()
                    ->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity'),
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
            ->with($this->listRelations())
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }
}
