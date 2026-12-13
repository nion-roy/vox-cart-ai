<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductImage;
use App\Services\CatalogService;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminCatalogController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalogService,
        private readonly InventoryService $inventoryService,
    ) {}

    public function categories(): Response
    {
        $categories = Category::query()
            ->select(['id', 'parent_id', 'name', 'slug', 'sort_order', 'is_active', 'is_featured'])
            ->with('parent:id,name')
            ->withCount('products')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate(20);

        return Inertia::render('Admin/Categories', [
            'categories' => $categories,
        ]);
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
            'is_featured' => ['sometimes', 'boolean'],
        ]);

        Category::query()->create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']).'-'.Str::lower(Str::random(4)),
            'description' => $validated['description'] ?? null,
            'is_featured' => (bool) ($validated['is_featured'] ?? false),
            'is_active' => true,
        ]);

        $this->catalogService->clearCatalogCache();

        return back()->with('success', 'Category created.');
    }

    public function brands(): Response
    {
        $brands = Brand::query()
            ->select(['id', 'name', 'slug', 'is_active'])
            ->withCount('products')
            ->orderBy('name')
            ->paginate(20);

        return Inertia::render('Admin/Brands', [
            'brands' => $brands,
        ]);
    }

    public function storeBrand(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        Brand::query()->create([
            'name' => $validated['name'],
            'slug' => Str::slug($validated['name']).'-'.Str::lower(Str::random(4)),
            'description' => $validated['description'] ?? null,
            'is_active' => true,
        ]);

        $this->catalogService->clearCatalogCache();

        return back()->with('success', 'Brand created.');
    }

    public function storeProduct(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:200'],
            'sku' => ['required', 'string', 'max:80', 'unique:products,sku'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'brand_id' => ['nullable', 'integer', 'exists:brands,id'],
            'price' => ['required', 'numeric', 'min:0'],
            'sale_price' => ['nullable', 'numeric', 'min:0'],
            'quantity' => ['required', 'integer', 'min:0'],
            'short_description' => ['nullable', 'string', 'max:500'],
            'image_url' => ['nullable', 'url', 'max:500'],
            'video_url' => ['nullable', 'url', 'max:500'],
        ]);

        DB::transaction(function () use ($validated): void {
            $product = Product::query()->create([
                'name' => $validated['name'],
                'slug' => Str::slug($validated['name']).'-'.Str::lower(Str::random(4)),
                'sku' => $validated['sku'],
                'category_id' => $validated['category_id'] ?? null,
                'brand_id' => $validated['brand_id'] ?? null,
                'price' => $validated['price'],
                'sale_price' => $validated['sale_price'] ?? null,
                'short_description' => $validated['short_description'] ?? null,
                'status' => 'active',
            ]);

            if (! empty($validated['image_url'])) {
                ProductImage::query()->create([
                    'product_id' => $product->id,
                    'url' => $validated['image_url'],
                    'media_type' => 'image',
                    'alt_text' => $product->name,
                    'is_primary' => true,
                    'sort_order' => 0,
                ]);
            }

            if (! empty($validated['video_url'])) {
                ProductImage::query()->create([
                    'product_id' => $product->id,
                    'url' => $validated['video_url'],
                    'media_type' => 'video',
                    'alt_text' => $product->name.' video',
                    'is_primary' => empty($validated['image_url']),
                    'sort_order' => 1,
                ]);
            }

            Inventory::query()->create([
                'product_id' => $product->id,
                'quantity' => $validated['quantity'],
                'low_stock_threshold' => (int) config('voxcart.default_low_stock_threshold', 5),
            ]);
        });

        return back()->with('success', 'Product created.');
    }

    public function inventory(): Response
    {
        $inventories = Inventory::query()
            ->select(['id', 'product_id', 'product_variant_id', 'quantity', 'reserved_quantity', 'sold_quantity', 'low_stock_threshold'])
            ->with(['product:id,name,sku', 'variant:id,name,sku'])
            ->orderByRaw('(quantity - reserved_quantity) ASC')
            ->paginate(20);

        return Inertia::render('Admin/Inventory', [
            'inventories' => $inventories,
        ]);
    }

    public function adjustInventory(Request $request, Inventory $inventory): RedirectResponse
    {
        $validated = $request->validate([
            'delta' => ['required', 'integer', 'not_in:0'],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $this->inventoryService->adjustStock(
            $inventory,
            (int) $validated['delta'],
            $validated['reason'],
            $request->user(),
        );

        return back()->with('success', 'Inventory adjusted.');
    }
}
