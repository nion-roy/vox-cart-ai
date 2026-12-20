<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\ProductSearchRequest;
use App\Http\Requests\Catalog\StoreProductReviewRequest;
use App\Http\Resources\BrandResource;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\CatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function show(Request $request, string $slug): Response
    {
        $detail = $this->catalogService->getProductDetailData($slug, $request);
        abort_if($detail === null, 404);

        return Inertia::render('Storefront/ProductDetail', [
            'product' => (new ProductResource($detail['product']))->resolve(),
            'relatedProducts' => ProductResource::collection($detail['related'])->resolve(),
        ])->withViewData([
            'meta' => $detail['meta'],
        ]);
    }

    public function storeReview(StoreProductReviewRequest $request, Product $product): RedirectResponse
    {
        $this->catalogService->submitReview($product, $request->user(), $request->validated());

        return back()->with('success', 'Thank you! Your review has been submitted and is pending approval.');
    }

    public function recordView(Product $product): JsonResponse
    {
        return response()->json([
            'views_count' => $this->catalogService->recordProductView($product),
        ]);
    }
}
