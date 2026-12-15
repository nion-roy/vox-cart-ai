<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BulkStockAdjustmentRequest;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\StockAdjustmentBatch;
use App\Models\StockMovement;
use App\Services\Admin\AdminProductService;
use App\Services\CatalogService;
use App\Services\InventoryService;
use Illuminate\Http\JsonResponse;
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

    public function inventory(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $stockStatus = trim((string) $request->input('stock_status', ''));
        $dateFrom = trim((string) $request->input('date_from', ''));
        $dateTo = trim((string) $request->input('date_to', ''));

        $inventories = Inventory::query()
            ->select(['id', 'product_id', 'product_variant_id', 'quantity', 'reserved_quantity', 'sold_quantity', 'low_stock_threshold', 'updated_at'])
            ->with(['product:id,name,slug,sku,cost_price', 'variant:id,name,sku,cost_price'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->whereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$search}%")->orWhere('sku', 'like', "%{$search}%"))
                        ->orWhereHas('variant', fn ($vq) => $vq->where('name', 'like', "%{$search}%")->orWhere('sku', 'like', "%{$search}%"));
                });
            })
            ->when($stockStatus === 'low', fn ($q) => $q->lowStock()->whereRaw('(quantity - reserved_quantity) > 0'))
            ->when($stockStatus === 'out', fn ($q) => $q->whereRaw('(quantity - reserved_quantity) <= 0'))
            ->when($stockStatus === 'in_stock', fn ($q) => $q->whereRaw('(quantity - reserved_quantity) > 0'))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('updated_at', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('updated_at', '<=', $dateTo))
            ->orderByRaw('(quantity - reserved_quantity) ASC')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Inventory', [
            'inventories' => $inventories,
            'filters' => [
                'search' => $search,
                'stock_status' => $stockStatus,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function adjustInventory(Request $request, Inventory $inventory): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['nullable', 'in:restock,adjustment,damage,loss,return'],
            'direction' => ['nullable', 'in:in,out'],
            'quantity' => ['nullable', 'integer', 'min:1'],
            'delta' => ['nullable', 'integer', 'not_in:0'],
            'unit_cost' => ['nullable', 'numeric', 'min:0'],
            'reason' => ['required', 'string', 'max:255'],
        ]);

        if (! empty($validated['type']) && ! empty($validated['quantity'])) {
            $product = $inventory->product()->firstOrFail();
            app(\App\Services\Admin\AdminProductService::class)->adjustStock($product, [
                'inventory_id' => $inventory->id,
                'type' => $validated['type'],
                'direction' => $validated['direction'] ?? 'in',
                'quantity' => (int) $validated['quantity'],
                'unit_cost' => $validated['unit_cost'] ?? null,
                'reason' => $validated['reason'],
            ], $request->user());
        } else {
            $this->inventoryService->adjustStock(
                $inventory,
                (int) ($validated['delta'] ?? 0),
                $validated['reason'],
                $request->user(),
            );
        }

        return back()->with('success', 'Stock adjusted and movement recorded.');
    }

    public function stockAdjustments(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $type = trim((string) $request->input('type', ''));
        $dateFrom = trim((string) $request->input('date_from', ''));
        $dateTo = trim((string) $request->input('date_to', ''));

        $batches = StockAdjustmentBatch::query()
            ->select(['id', 'reference_number', 'user_id', 'type', 'direction', 'reason', 'total_items', 'total_quantity', 'total_cost', 'adjusted_at'])
            ->with([
                'user:id,name',
                'movements:id,stock_adjustment_batch_id,inventory_id,type,quantity_delta,quantity_after,unit_cost,total_cost',
                'movements.inventory:id,product_id,product_variant_id',
                'movements.inventory.product:id,name,slug,sku',
                'movements.inventory.variant:id,name,sku',
            ])
            ->when($type !== '', fn ($q) => $q->where('type', $type))
            ->when($dateFrom !== '', fn ($q) => $q->whereDate('adjusted_at', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($q) => $q->whereDate('adjusted_at', '<=', $dateTo))
            ->when($search !== '', function ($q) use ($search): void {
                $q->where(function ($sq) use ($search): void {
                    $sq->where('reference_number', 'like', "%{$search}%")
                        ->orWhere('reason', 'like', "%{$search}%");
                });
            })
            ->latest('adjusted_at')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/StockAdjustments', [
            'batches' => $batches,
            'filters' => [
                'search' => $search,
                'type' => $type,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function createStockAdjustment(): Response
    {
        return Inertia::render('Admin/StockAdjustmentCreate');
    }

    public function searchStockItems(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));
        if ($q === '') {
            return response()->json([]);
        }

        $items = Inventory::query()
            ->select(['id', 'product_id', 'product_variant_id', 'quantity', 'reserved_quantity'])
            ->with([
                'product:id,name,slug,sku,cost_price',
                'product.images' => fn ($q) => $q
                    ->select(['id', 'product_id', 'url', 'is_primary', 'sort_order'])
                    ->where('media_type', 'image'),
                'variant:id,name,sku,cost_price',
            ])
            ->where(function ($query): void {
                $query->where(function ($sq): void {
                    $sq->whereNull('product_variant_id')
                        ->whereHas('product', fn ($pq) => $pq->where('product_type', 'single'));
                })->orWhereHas('variant', fn ($vq) => $vq->where('is_active', true));
            })
            ->where(function ($query) use ($q): void {
                $query->whereHas('product', function ($pq) use ($q): void {
                    $pq->where('name', 'like', "%{$q}%")
                        ->orWhere('sku', 'like', "%{$q}%")
                        ->orWhere('barcode', 'like', "%{$q}%");
                })->orWhereHas('variant', function ($vq) use ($q): void {
                    $vq->where('name', 'like', "%{$q}%")
                        ->orWhere('sku', 'like', "%{$q}%")
                        ->orWhere('barcode', 'like', "%{$q}%");
                });
            })
            ->orderBy('product_id')
            ->orderBy('product_variant_id')
            ->limit(25)
            ->get()
            ->map(fn (Inventory $inv) => [
                'id' => $inv->id,
                'product_name' => $inv->product?->name ?? 'Product',
                'variant_name' => $inv->variant?->name,
                'sku' => $inv->variant?->sku ?? $inv->product?->sku ?? '',
                'image_url' => $inv->product?->images->first()?->url,
                'cost_price' => (float) ($inv->variant?->cost_price ?? $inv->product?->cost_price ?? 0),
                'available' => max(0, $inv->quantity - $inv->reserved_quantity),
            ]);

        return response()->json($items);
    }

    /**
     * @throws Throwable
     */
    public function storeBulkStockAdjustment(
        BulkStockAdjustmentRequest $request,
        AdminProductService $adminProductService,
    ): RedirectResponse {
        $batch = $adminProductService->bulkAdjustStock($request->validated(), $request->user());

        return redirect()
            ->route('admin.stock-adjustments.invoice', $batch->reference_number)
            ->with('success', "Stock adjustment #{$batch->reference_number} recorded.");
    }

    public function stockAdjustmentInvoice(StockAdjustmentBatch $batch): Response
    {
        $batch->load([
            'user:id,name,email',
            'movements:id,stock_adjustment_batch_id,inventory_id,type,quantity_delta,quantity_after,unit_cost,total_cost,reason',
            'movements.inventory:id,product_id,product_variant_id',
            'movements.inventory.product:id,name,slug,sku',
            'movements.inventory.variant:id,name,sku',
        ]);

        return Inertia::render('Admin/StockAdjustmentInvoice', [
            'batch' => $batch,
        ]);
    }
}
