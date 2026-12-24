<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdjustProductStockRequest;
use App\Http\Requests\Admin\StoreProductRequest;
use App\Http\Requests\Admin\UpdateProductRequest;
use App\Models\Product;
use App\Services\Admin\AdminAttributeService;
use App\Services\Admin\AdminProductService;
use App\Services\CatalogService;
use App\Support\AdminDateRange;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AdminProductController extends Controller
{
    public function __construct(
        private readonly AdminProductService $productService,
        private readonly CatalogService $catalogService,
        private readonly AdminAttributeService $attributeService,
    ) {}

    public function index(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;

        $range = AdminDateRange::fromRequest($request);

        $filters = [
            'search' => trim((string) $request->input('search', '')),
            'category_id' => trim((string) $request->input('category_id', '')),
            'brand_id' => trim((string) $request->input('brand_id', '')),
            'status' => trim((string) $request->input('status', '')),
            'product_type' => trim((string) $request->input('product_type', '')),
            'preorder' => trim((string) $request->input('preorder', '')),
            'stock_status' => trim((string) $request->input('stock_status', '')),
            'date_from' => $range->from,
            'date_to' => $range->to,
            'per_page' => $perPage,
        ];

        $indexData = $this->productService->getIndexData($filters, $perPage);

        return Inertia::render('Admin/Products', [
            'products' => $indexData['products'],
            'summary' => $indexData['summary'],
            'categories' => $this->catalogService->getCategories()->map(fn ($c) => ['id' => $c->id, 'name' => $c->name]),
            'brands' => $this->catalogService->getBrands()->map(fn ($b) => ['id' => $b->id, 'name' => $b->name]),
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/ProductCreate', [
            'categories' => $this->catalogService->getCategories()->map(fn ($c) => ['id' => $c->id, 'name' => $c->name]),
            'brands' => $this->catalogService->getBrands()->map(fn ($b) => ['id' => $b->id, 'name' => $b->name]),
            'attributes' => $this->formatAttributesForForm(),
            'defaultLowStockThreshold' => (int) config('voxcart.default_low_stock_threshold', 5),
        ]);
    }

    /**
     * @throws Throwable
     */
    public function store(StoreProductRequest $request): RedirectResponse
    {
        $product = $this->productService->createProduct($request->validated(), $request->user());

        return redirect()
            ->route('admin.products.show', $product->slug)
            ->with('success', 'Product created successfully.');
    }

    public function show(Product $product): Response
    {
        $details = $this->productService->getProductDetailsData($product->id);

        return Inertia::render('Admin/ProductDetails', $details);
    }

    public function edit(Product $product): Response
    {
        $details = $this->productService->getProductDetailsData($product->id);

        return Inertia::render('Admin/ProductEdit', [
            'product' => $details['product'],
            'financials' => $details['financials'],
            'categories' => $this->catalogService->getCategories()->map(fn ($c) => ['id' => $c->id, 'name' => $c->name]),
            'brands' => $this->catalogService->getBrands()->map(fn ($b) => ['id' => $b->id, 'name' => $b->name]),
            'attributes' => $this->formatAttributesForForm(),
            'defaultLowStockThreshold' => (int) config('voxcart.default_low_stock_threshold', 5),
        ]);
    }

    /**
     * @return array<int, array{name: string, values: array<int, string>}>
     */
    private function formatAttributesForForm(): array
    {
        return $this->attributeService->getActiveAttributes()
            ->map(fn ($attr) => [
                'name' => $attr->name,
                'values' => $attr->values->pluck('value')->values()->all(),
            ])
            ->values()
            ->all();
    }

    /**
     * @throws Throwable
     */
    public function update(UpdateProductRequest $request, Product $product): RedirectResponse
    {
        $updated = $this->productService->updateProduct($product, $request->validated(), $request->user());

        return redirect()
            ->route('admin.products')
            ->with('success', 'Product updated successfully.');
    }

    /**
     * @throws Throwable
     */
    public function adjustStock(AdjustProductStockRequest $request, Product $product): RedirectResponse
    {
        $this->productService->adjustStock($product, $request->validated(), $request->user());

        return back()->with('success', 'Stock adjusted and movement recorded.');
    }

    /**
     * @throws Throwable
     */
    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $this->productService->deleteProduct($product, $request->user());

        return redirect()
            ->route('admin.products')
            ->with('success', 'Product deleted.');
    }
}
