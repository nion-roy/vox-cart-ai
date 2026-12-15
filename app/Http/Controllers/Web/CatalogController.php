<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\ProductSearchRequest;
use App\Http\Resources\BrandResource;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Models\AdminNotification;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductReview;
use App\Services\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalogService,
    ) {}

    public function index(ProductSearchRequest $request): Response|JsonResponse
    {
        $filters = $request->validated();

        if ($request->boolean('load_more') && $request->wantsJson()) {
            $slice = $this->catalogService->searchSlice($filters, (int) ($filters['offset'] ?? 0), 5);

            return response()->json([
                'data' => ProductResource::collection($slice['items'])->resolve(),
                'meta' => [
                    'total' => $slice['total'],
                ],
            ]);
        }

        $products = $this->catalogService->search($filters, (int) ($filters['per_page'] ?? 24));

        return Inertia::render('Storefront/Catalog', [
            'products' => ProductResource::collection($products),
            'categories' => CategoryResource::collection($this->catalogService->getCategories())->resolve(),
            'brands' => BrandResource::collection($this->catalogService->getBrands())->resolve(),
            'filters' => (object) $filters,
        ]);
    }

    public function show(string $slug): Response
    {
        $product = $this->catalogService->getProductBySlug($slug);
        abort_if($product === null, 404);

        Product::query()->where('id', $product->id)->increment('views_count');
        $product->views_count = (int) ($product->views_count ?? 0) + 1;

        $product->loadMissing([
            'reviews' => fn ($q) => $q->where('is_approved', true)->latest('id')->limit(15)->with('user:id,name'),
        ]);

        $related = $this->catalogService->getRelated($product, 12);

        $forwardedProto = request()->header('X-Forwarded-Proto');
        $scheme = $forwardedProto ? explode(',', $forwardedProto)[0] : request()->getScheme();
        $forwardedHost = request()->header('X-Forwarded-Host');
        $host = $forwardedHost ? explode(',', $forwardedHost)[0] : request()->getHttpHost();
        $origin = trim($scheme).'://'.trim($host);

        $primaryMedia = $product->images->where('media_type', '!=', 'video')->firstWhere('is_primary', true)
            ?? $product->images->where('media_type', '!=', 'video')->first()
            ?? $product->images->first();
        $rawImage = $primaryMedia?->url ?? $product->primary_image ?? 'images/product-placeholder.svg';

        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);
        $requestHost = request()->getHost();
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

        return Inertia::render('Storefront/ProductDetail', [
            'product' => (new ProductResource($product))->resolve(),
            'relatedProducts' => ProductResource::collection($related)->resolve(),
        ])->withViewData([
            'meta' => [
                'title' => "{$product->name} - ".config('app.name', 'VoxCart AI'),
                'description' => $plainDescription,
                'image' => $absoluteImage,
                'url' => $origin.'/'.ltrim(request()->path(), '/'),
                'type' => 'product',
            ],
        ]);
    }

    public function storeReview(Request $request, Product $product): RedirectResponse
    {
        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'title' => ['nullable', 'string', 'max:120'],
            'comment' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $user = $request->user();
        $isVerified = OrderItem::query()
            ->where('product_id', $product->id)
            ->whereHas('order', fn ($q) => $q->where('user_id', $user->id))
            ->exists();

        DB::transaction(function () use ($product, $user, $validated, $isVerified): void {
            $review = ProductReview::query()->create([
                'product_id' => $product->id,
                'user_id' => $user->id,
                'rating' => $validated['rating'],
                'title' => $validated['title'] ?? null,
                'comment' => $validated['comment'],
                'is_verified_purchase' => $isVerified,
                'is_approved' => false,
            ]);

            AdminNotification::query()->create([
                'type' => 'review',
                'title' => "New {$validated['rating']}★ Review (Pending)",
                'message' => "{$user->name} reviewed {$product->name}: ".mb_substr(trim($validated['comment']), 0, 120),
                'payload' => [
                    'review_id' => $review->id,
                    'product_id' => $product->id,
                ],
                'link' => '/admin/reviews?status=pending',
            ]);
        });

        return back()->with('success', 'Thank you! Your review has been submitted and is pending approval.');
    }

    public function recordView(Product $product): JsonResponse
    {
        Product::query()->where('id', $product->id)->increment('views_count');

        return response()->json([
            'views_count' => (int) ($product->views_count ?? 0) + 1,
        ]);
    }
}
