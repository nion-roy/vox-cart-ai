<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\ProductSearchRequest;
use App\Http\Resources\BrandResource;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Services\CatalogService;
use Inertia\Inertia;
use Inertia\Response;

class CatalogController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalogService,
    ) {}

    public function index(ProductSearchRequest $request): Response
    {
        $filters = $request->validated();
        $products = $this->catalogService->search($filters, (int) ($filters['per_page'] ?? 16));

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

        $related = $this->catalogService->getRelated($product, 4);

        return Inertia::render('Storefront/ProductDetail', [
            'product' => (new ProductResource($product))->resolve(),
            'relatedProducts' => ProductResource::collection($related)->resolve(),
        ]);
    }
}
