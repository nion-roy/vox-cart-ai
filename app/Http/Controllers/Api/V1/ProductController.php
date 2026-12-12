<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Catalog\ProductSearchRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Services\CatalogService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalogService,
    ) {}

    public function search(ProductSearchRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();
        $products = $this->catalogService->search($filters, (int) ($filters['per_page'] ?? 12));

        return ProductResource::collection($products);
    }

    public function show(Product $product): ProductResource
    {
        abort_if($product->status !== 'active', 404);

        $loaded = $this->catalogService->getProductById($product->id);
        abort_if($loaded === null, 404);

        return new ProductResource($loaded);
    }
}
