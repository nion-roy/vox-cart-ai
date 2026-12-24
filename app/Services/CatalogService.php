<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\User;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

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

    public function recordProductView(Product $product): int
    {
        Product::query()->where('id', $product->id)->increment('views_count');

        return (int) ($product->views_count ?? 0) + 1;
    }

    /**
     * @return array{product: Product, related: Collection<int, Product>, meta: array<string, string>}|null
     */
    public function getProductDetailData(string $slug, Request $request): ?array
    {
        $product = $this->getProductBySlug($slug);
        if ($product === null) {
            return null;
        }

        $product->views_count = $this->recordProductView($product);

        $product->loadMissing([
            'reviews' => fn ($q) => $q
                ->select(['id', 'product_id', 'user_id', 'rating', 'title', 'comment', 'admin_reply', 'replied_at', 'is_approved', 'is_verified_purchase', 'created_at'])
                ->where('is_approved', true)
                ->latest('id')
                ->limit(15)
                ->with('user:id,name'),
        ]);

        $related = $this->getRelated($product, 12);

        $forwardedProto = $request->header('X-Forwarded-Proto');
        $scheme = $forwardedProto ? explode(',', $forwardedProto)[0] : $request->getScheme();
        $forwardedHost = $request->header('X-Forwarded-Host');
        $host = $forwardedHost ? explode(',', $forwardedHost)[0] : $request->getHttpHost();
        $origin = trim($scheme).'://'.trim($host);

        $primaryMedia = $product->images->where('media_type', '!=', 'video')->firstWhere('is_primary', true)
            ?? $product->images->where('media_type', '!=', 'video')->first()
            ?? $product->images->first();
        $rawImage = $primaryMedia?->url ?? $product->primary_image ?? 'images/product-placeholder.svg';

        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);
        $requestHost = $request->getHost();
        $parsedImageHost = parse_url($rawImage, PHP_URL_HOST);

        if (Str::startsWith($rawImage, ['http://', 'https://'])) {
            if ($parsedImageHost !== null && in_array($parsedImageHost, array_filter([$appHost, $requestHost]), true)) {
                $parsedPath = parse_url($rawImage, PHP_URL_PATH) ?: '';
                $parsedQuery = parse_url($rawImage, PHP_URL_QUERY);
                $absoluteImage = $origin.'/'.ltrim($parsedPath, '/').($parsedQuery ? '?'.$parsedQuery : '');
            } else {
                $absoluteImage = $rawImage;
            }
        } else {
            $absoluteImage = $origin.'/'.ltrim($rawImage, '/');
        }

        $plainDescription = Str::limit(
            trim(strip_tags((string) ($product->short_description ?: $product->description ?: $product->name))),
            160
        );

        return [
            'product' => $product,
            'related' => $related,
            'meta' => [
                'title' => "{$product->name} - ".config('app.name', 'VoxCart AI'),
                'description' => $plainDescription,
                'image' => $absoluteImage,
                'url' => $origin.'/'.ltrim($request->path(), '/'),
                'type' => 'product',
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function submitReview(Product $product, User $user, array $data): ProductReview
    {
        $isVerified = OrderItem::query()
            ->where('product_id', $product->id)
            ->whereHas('order', fn ($q) => $q->where('user_id', $user->id))
            ->exists();

        DB::beginTransaction();

        try {
            $review = ProductReview::query()->create([
                'product_id' => $product->id,
                'user_id' => $user->id,
                'rating' => (int) $data['rating'],
                'title' => ! empty($data['title']) ? trim((string) $data['title']) : null,
                'comment' => trim((string) $data['comment']),
                'is_verified_purchase' => $isVerified,
                'is_approved' => false,
            ]);

            AdminNotification::query()->create([
                'type' => 'review',
                'title' => "New {$review->rating}★ Review (Pending)",
                'message' => "{$user->name} reviewed {$product->name}: ".mb_substr($review->comment, 0, 120),
                'payload' => [
                    'review_id' => $review->id,
                    'product_id' => $product->id,
                ],
                'link' => '/admin/reviews?status=pending',
            ]);

            DB::commit();

            return $review;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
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
        Cache::forget('catalog.category_slug_map');
        Cache::forget('catalog.brand_slug_map');
        Cache::forget('admin.product_filter_categories');
        Cache::forget('admin.product_filter_brands');
        Cache::forget('ai.store_catalog_context');
        Cache::forget('ai.active_categories_map');
        Cache::forget('ai.active_brands_list');
    }
}
