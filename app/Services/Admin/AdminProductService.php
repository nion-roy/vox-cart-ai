<?php

namespace App\Services\Admin;

use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\StockAdjustmentBatch;
use App\Models\StockMovement;
use App\Models\User;
use App\Repositories\Contracts\AdminProductRepositoryInterface;
use App\Services\AuditService;
use App\Services\CatalogService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class AdminProductService
{
    public function __construct(
        private readonly AdminProductRepositoryInterface $productRepository,
        private readonly CatalogService $catalogService,
        private readonly AuditService $auditService,
    ) {}

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function getIndexData(array $filters, int $perPage = 10): array
    {
        $products = $this->productRepository->paginateForAdmin($filters, $perPage);
        $productIds = $products->getCollection()->pluck('id')->all();
        $profitLossByProduct = $this->productRepository->getProfitLossStatsForProducts(
            $productIds,
            $filters['date_from'] ?? null,
            $filters['date_to'] ?? null,
        );

        $products->getCollection()->transform(function (Product $product) use ($profitLossByProduct): Product {
            $stats = $profitLossByProduct[$product->id] ?? [
                'units_sold' => 0,
                'revenue' => 0.0,
                'cogs' => 0.0,
                'loss_units' => 0,
                'loss_cost' => 0.0,
                'net_profit' => 0.0,
            ];

            $totalStock = $product->inventories->sum('quantity');
            $reservedStock = $product->inventories->sum('reserved_quantity');
            $availableStock = max(0, $totalStock - $reservedStock);
            $lowThreshold = $product->inventories->min('low_stock_threshold') ?? (int) config('voxcart.default_low_stock_threshold', 5);

            $inventoryCostValue = 0.0;
            if ($product->product_type === 'variable' && $product->variants->isNotEmpty()) {
                $inventoryByVariant = $product->inventories->keyBy('product_variant_id');
                foreach ($product->variants as $variant) {
                    $qty = (int) ($inventoryByVariant->get($variant->id)?->quantity ?? 0);
                    $inventoryCostValue += $qty * (float) $variant->cost_price;
                }
            } else {
                $inventoryCostValue = $totalStock * (float) $product->cost_price;
            }

            $product->setAttribute('profit_loss', $stats);
            $product->setAttribute('stock_summary', [
                'total' => $totalStock,
                'reserved' => $reservedStock,
                'available' => $availableStock,
                'is_low' => $availableStock > 0 && $availableStock <= $lowThreshold,
                'is_out' => $availableStock <= 0,
                'cost_value' => round($inventoryCostValue, 2),
            ]);

            return $product;
        });

        return [
            'products' => $products,
            'summary' => $this->productRepository->getGlobalSummaryMetrics(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function getProductDetailsData(int $productId): array
    {
        return Cache::remember("admin.product.details.{$productId}", 120, function () use ($productId): array {
            $product = $this->productRepository->findWithDetails($productId);

            if (! $product) {
                abort(404, 'Product not found.');
            }

            return [
                'product' => $product,
                'financials' => $this->productRepository->getProductFinancialBreakdown($product),
                'movements' => $this->productRepository->getStockMovementsForProduct($product->id, 50),
            ];
        });
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function createProduct(array $data, ?User $actor = null): Product
    {
        DB::beginTransaction();

        try {
            $firstVariant = ($data['product_type'] ?? 'single') === 'variable' ? ($data['variants'][0] ?? null) : null;
            $basePrice = $data['price'] ?? ($firstVariant['price'] ?? 0);
            $baseSalePrice = $data['sale_price'] ?? ($firstVariant['sale_price'] ?? null);
            $baseCostPrice = $data['cost_price'] ?? ($firstVariant['cost_price'] ?? 0);

            $product = Product::query()->create([
                'category_id' => $data['category_id'] ?? null,
                'brand_id' => $data['brand_id'] ?? null,
                'name' => $data['name'],
                'slug' => $this->generateUniqueSlug($data['name']),
                'sku' => $data['sku'],
                'barcode' => ! empty($data['barcode']) ? $data['barcode'] : $this->generateBarcode(),
                'product_type' => $data['product_type'],
                'short_description' => $data['short_description'] ?? null,
                'description' => $data['description'] ?? null,
                'specifications' => $this->normalizeSpecifications($data['specifications'] ?? []),
                'price' => $basePrice,
                'sale_price' => $baseSalePrice,
                'cost_price' => $baseCostPrice,
                'status' => $data['status'] ?? 'active',
                'is_featured' => (bool) ($data['is_featured'] ?? false),
                'is_trending' => (bool) ($data['is_trending'] ?? false),
                'is_preorder' => (bool) ($data['is_preorder'] ?? false),
                'preorder_price' => ($data['is_preorder'] ?? false) ? ($data['preorder_price'] ?? null) : null,
                'preorder_limit' => ($data['is_preorder'] ?? false) ? ($data['preorder_limit'] ?? null) : null,
                'preorder_release_date' => ($data['is_preorder'] ?? false) ? ($data['preorder_release_date'] ?? null) : null,
                'preorder_note' => ($data['is_preorder'] ?? false) ? ($data['preorder_note'] ?? null) : null,
                'meta_title' => $data['meta_title'] ?? null,
                'meta_description' => $data['meta_description'] ?? null,
            ]);

            $this->syncMedia($product, $data);

            if ($product->product_type === 'variable') {
                $this->syncVariantsOnCreate($product, $data['variants'] ?? [], $actor);
            } else {
                $initialQty = (int) ($data['quantity'] ?? 0);
                $threshold = (int) ($data['low_stock_threshold'] ?? config('voxcart.default_low_stock_threshold', 5));

                $inventory = Inventory::query()->create([
                    'product_id' => $product->id,
                    'quantity' => $initialQty,
                    'low_stock_threshold' => $threshold,
                ]);

                if ($initialQty > 0) {
                    $unitCost = (float) $product->cost_price;
                    StockMovement::query()->create([
                        'inventory_id' => $inventory->id,
                        'user_id' => $actor?->id,
                        'type' => 'initial',
                        'quantity_delta' => $initialQty,
                        'quantity_after' => $initialQty,
                        'unit_cost' => $unitCost,
                        'total_cost' => round($initialQty * $unitCost, 2),
                        'reason' => 'Initial product stock on creation',
                    ]);
                }
            }

            $this->auditService->log('product.created', $actor, $product, null, [
                'name' => $product->name,
                'sku' => $product->sku,
                'product_type' => $product->product_type,
            ]);

            DB::commit();
            $this->catalogService->clearCatalogCache();
            Cache::forget('admin.products.global_summary');
            Cache::forget("admin.product.details.{$product->id}");

            return $product;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateProduct(Product $product, array $data, ?User $actor = null): Product
    {
        DB::beginTransaction();

        try {
            $oldValues = $product->only(['name', 'sku', 'product_type', 'price', 'sale_price', 'cost_price', 'status', 'is_preorder']);
            $firstVariant = ($data['product_type'] ?? 'single') === 'variable' ? ($data['variants'][0] ?? null) : null;
            $basePrice = $data['price'] ?? ($firstVariant['price'] ?? $product->price);
            $baseSalePrice = $data['sale_price'] ?? ($firstVariant['sale_price'] ?? $product->sale_price);
            $baseCostPrice = $data['cost_price'] ?? ($firstVariant['cost_price'] ?? $product->cost_price);

            $product->update([
                'category_id' => $data['category_id'] ?? null,
                'brand_id' => $data['brand_id'] ?? null,
                'name' => $data['name'],
                'sku' => $data['sku'],
                'barcode' => ! empty($data['barcode']) ? $data['barcode'] : ($product->barcode ?: $this->generateBarcode()),
                'product_type' => $data['product_type'],
                'short_description' => $data['short_description'] ?? null,
                'description' => $data['description'] ?? null,
                'specifications' => $this->normalizeSpecifications($data['specifications'] ?? []),
                'price' => $basePrice,
                'sale_price' => $baseSalePrice,
                'cost_price' => $baseCostPrice,
                'status' => $data['status'] ?? 'active',
                'is_featured' => (bool) ($data['is_featured'] ?? false),
                'is_trending' => (bool) ($data['is_trending'] ?? false),
                'is_preorder' => (bool) ($data['is_preorder'] ?? false),
                'preorder_price' => ($data['is_preorder'] ?? false) ? ($data['preorder_price'] ?? null) : null,
                'preorder_limit' => ($data['is_preorder'] ?? false) ? ($data['preorder_limit'] ?? null) : null,
                'preorder_release_date' => ($data['is_preorder'] ?? false) ? ($data['preorder_release_date'] ?? null) : null,
                'preorder_note' => ($data['is_preorder'] ?? false) ? ($data['preorder_note'] ?? null) : null,
                'meta_title' => $data['meta_title'] ?? null,
                'meta_description' => $data['meta_description'] ?? null,
            ]);

            $this->syncMedia($product, $data);

            if ($product->product_type === 'variable') {
                $this->syncVariantsOnUpdate($product, $data['variants'] ?? [], $actor);
            } else {
                $threshold = (int) ($data['low_stock_threshold'] ?? config('voxcart.default_low_stock_threshold', 5));
                Inventory::query()->updateOrCreate(
                    ['product_id' => $product->id, 'product_variant_id' => null],
                    ['low_stock_threshold' => $threshold]
                );
            }

            $this->auditService->log('product.updated', $actor, $product, $oldValues, [
                'name' => $product->name,
                'sku' => $product->sku,
                'product_type' => $product->product_type,
                'price' => $product->price,
                'cost_price' => $product->cost_price,
                'status' => $product->status,
            ]);

            DB::commit();
            $this->catalogService->clearCatalogCache();
            Cache::forget('admin.products.global_summary');
            Cache::forget("admin.product.details.{$product->id}");

            return $product->fresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function adjustStock(Product $product, array $data, User $actor): StockMovement
    {
        DB::beginTransaction();

        try {
            $inventory = Inventory::query()
                ->where('id', (int) $data['inventory_id'])
                ->where('product_id', $product->id)
                ->with('variant:id,cost_price')
                ->lockForUpdate()
                ->firstOrFail();

            $qty = (int) $data['quantity'];
            $type = (string) $data['type'];

            $delta = match ($type) {
                'restock', 'return' => $qty,
                'damage', 'loss' => -$qty,
                'adjustment' => ($data['direction'] ?? 'in') === 'out' ? -$qty : $qty,
                default => throw new RuntimeException('Invalid stock movement type.'),
            };

            $newQuantity = $inventory->quantity + $delta;
            if ($newQuantity < 0) {
                throw ValidationException::withMessages([
                    'quantity' => 'Insufficient stock. Available quantity cannot become negative.',
                ]);
            }

            $inventory->quantity = $newQuantity;
            $inventory->save();

            $defaultCost = (float) ($inventory->variant?->cost_price ?? $product->cost_price ?? 0);
            $unitCost = isset($data['unit_cost']) && $data['unit_cost'] !== '' && $data['unit_cost'] !== null
                ? (float) $data['unit_cost']
                : $defaultCost;

            $movement = StockMovement::query()->create([
                'inventory_id' => $inventory->id,
                'user_id' => $actor->id,
                'type' => $type,
                'quantity_delta' => $delta,
                'quantity_after' => $newQuantity,
                'unit_cost' => round($unitCost, 2),
                'total_cost' => round(abs($delta) * $unitCost, 2),
                'reason' => $data['reason'],
            ]);

            $this->auditService->log('product.stock_adjusted', $actor, $product, null, [
                'inventory_id' => $inventory->id,
                'type' => $type,
                'delta' => $delta,
                'quantity_after' => $newQuantity,
                'reason' => $data['reason'],
            ]);

            DB::commit();
            Cache::forget('admin.products.global_summary');
            Cache::forget("admin.product.details.{$product->id}");

            return $movement;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Adjust stock for one or multiple products/variants atomically and create an adjustment batch invoice.
     *
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function bulkAdjustStock(array $data, User $actor): StockAdjustmentBatch
    {
        DB::beginTransaction();

        try {
            $type = (string) $data['type'];
            $direction = (string) ($data['direction'] ?? 'in');
            $reason = (string) $data['reason'];
            $items = $data['items'] ?? [];

            $batch = StockAdjustmentBatch::query()->create([
                'reference_number' => 'ADJ-'.now()->format('Ymd').'-'.Str::upper(Str::random(4)),
                'user_id' => $actor->id,
                'type' => $type,
                'direction' => $direction,
                'reason' => $reason,
                'adjusted_at' => now(),
            ]);

            $inventoryIds = collect($items)->pluck('inventory_id')->map(fn ($id) => (int) $id)->all();
            $inventories = Inventory::query()
                ->whereIn('id', $inventoryIds)
                ->with(['product:id,name,cost_price', 'variant:id,name,cost_price'])
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $processed = 0;
            $totalQuantity = 0;
            $totalCost = 0.0;

            foreach ($items as $idx => $item) {
                $inventory = $inventories->get((int) $item['inventory_id']);
                if (! $inventory) {
                    continue;
                }

                $qty = (int) $item['quantity'];
                $delta = match ($type) {
                    'restock', 'return' => $qty,
                    'damage', 'loss' => -$qty,
                    'adjustment' => $direction === 'out' ? -$qty : $qty,
                    default => throw new RuntimeException('Invalid stock movement type.'),
                };

                $newQuantity = $inventory->quantity + $delta;
                if ($newQuantity < 0) {
                    $label = $inventory->variant?->name ?? $inventory->product?->name ?? "Item #{$inventory->id}";
                    throw ValidationException::withMessages([
                        "items.{$idx}.quantity" => "Insufficient stock for {$label}. Available: {$inventory->quantity}.",
                    ]);
                }

                $inventory->quantity = $newQuantity;
                $inventory->save();

                $defaultCost = (float) ($inventory->variant?->cost_price ?? $inventory->product?->cost_price ?? 0);
                $unitCost = isset($item['unit_cost']) && $item['unit_cost'] !== '' && $item['unit_cost'] !== null
                    ? (float) $item['unit_cost']
                    : $defaultCost;
                $lineTotalCost = round(abs($delta) * $unitCost, 2);

                StockMovement::query()->create([
                    'stock_adjustment_batch_id' => $batch->id,
                    'inventory_id' => $inventory->id,
                    'user_id' => $actor->id,
                    'type' => $type,
                    'quantity_delta' => $delta,
                    'quantity_after' => $newQuantity,
                    'unit_cost' => round($unitCost, 2),
                    'total_cost' => $lineTotalCost,
                    'reason' => $reason,
                ]);

                $processed++;
                $totalQuantity += abs($delta);
                $totalCost += $lineTotalCost;
            }

            $batch->update([
                'total_items' => $processed,
                'total_quantity' => $totalQuantity,
                'total_cost' => round($totalCost, 2),
            ]);

            $this->auditService->log('product.bulk_stock_adjusted', $actor, $batch, null, [
                'reference_number' => $batch->reference_number,
                'type' => $type,
                'items_count' => $processed,
                'reason' => $reason,
            ]);

            DB::commit();
            Cache::forget('admin.products.global_summary');
            $inventories->pluck('product_id')->unique()->each(
                fn ($pid) => Cache::forget("admin.product.details.{$pid}")
            );

            return $batch;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteProduct(Product $product, ?User $actor = null): void
    {
        DB::beginTransaction();

        try {
            $this->auditService->log('product.deleted', $actor, $product, [
                'name' => $product->name,
                'sku' => $product->sku,
            ]);

            $product->delete();

            DB::commit();
            $this->catalogService->clearCatalogCache();
            Cache::forget('admin.products.global_summary');
            Cache::forget("admin.product.details.{$product->id}");
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $variants
     */
    private function syncVariantsOnCreate(Product $product, array $variants, ?User $actor): void
    {
        foreach ($variants as $row) {
            $variant = ProductVariant::query()->create([
                'product_id' => $product->id,
                'name' => $row['name'],
                'sku' => $row['sku'],
                'barcode' => ! empty($row['barcode']) ? $row['barcode'] : $this->generateBarcode(),
                'price' => $row['price'],
                'sale_price' => $row['sale_price'] ?? null,
                'cost_price' => $row['cost_price'],
                'attributes' => $row['attributes'] ?? [],
                'is_active' => (bool) ($row['is_active'] ?? true),
                'is_preorder' => (bool) ($row['is_preorder'] ?? false),
                'preorder_limit' => ($row['is_preorder'] ?? false) ? ($row['preorder_limit'] ?? null) : null,
            ]);

            $qty = (int) ($row['quantity'] ?? 0);
            $threshold = (int) ($row['low_stock_threshold'] ?? config('voxcart.default_low_stock_threshold', 5));

            $inventory = Inventory::query()->create([
                'product_id' => $product->id,
                'product_variant_id' => $variant->id,
                'quantity' => $qty,
                'low_stock_threshold' => $threshold,
            ]);

            if ($qty > 0) {
                $unitCost = (float) $variant->cost_price;
                StockMovement::query()->create([
                    'inventory_id' => $inventory->id,
                    'user_id' => $actor?->id,
                    'type' => 'initial',
                    'quantity_delta' => $qty,
                    'quantity_after' => $qty,
                    'unit_cost' => $unitCost,
                    'total_cost' => round($qty * $unitCost, 2),
                    'reason' => "Initial stock for variant {$variant->name}",
                ]);
            }
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $variants
     */
    private function syncVariantsOnUpdate(Product $product, array $variants, ?User $actor): void
    {
        $keptIds = [];

        $skus = collect($variants)->pluck('sku')->filter()->values()->all();
        $existingVariantsBySku = ProductVariant::query()
            ->select(['id', 'sku'])
            ->whereIn('sku', $skus)
            ->get()
            ->keyBy('sku');

        foreach ($variants as $row) {
            $variantId = isset($row['id']) ? (int) $row['id'] : null;
            $conflict = $existingVariantsBySku->get($row['sku']);

            if ($conflict && (int) $conflict->id !== $variantId) {
                throw ValidationException::withMessages([
                    'variants' => "Variant SKU '{$row['sku']}' is already in use by another variant.",
                ]);
            }

            if ($variantId !== null) {
                $variant = ProductVariant::query()
                    ->where('id', $variantId)
                    ->where('product_id', $product->id)
                    ->firstOrFail();

                $variant->update([
                    'name' => $row['name'],
                    'sku' => $row['sku'],
                    'barcode' => ! empty($row['barcode']) ? $row['barcode'] : ($variant->barcode ?: $this->generateBarcode()),
                    'price' => $row['price'],
                    'sale_price' => $row['sale_price'] ?? null,
                    'cost_price' => $row['cost_price'],
                    'attributes' => $row['attributes'] ?? [],
                    'is_active' => (bool) ($row['is_active'] ?? true),
                    'is_preorder' => (bool) ($row['is_preorder'] ?? false),
                    'preorder_limit' => ($row['is_preorder'] ?? false) ? ($row['preorder_limit'] ?? null) : null,
                ]);

                $threshold = (int) ($row['low_stock_threshold'] ?? config('voxcart.default_low_stock_threshold', 5));
                Inventory::query()->updateOrCreate(
                    ['product_id' => $product->id, 'product_variant_id' => $variant->id],
                    ['low_stock_threshold' => $threshold]
                );

                $keptIds[] = $variant->id;
            } else {
                $variant = ProductVariant::query()->create([
                    'product_id' => $product->id,
                    'name' => $row['name'],
                    'sku' => $row['sku'],
                    'barcode' => ! empty($row['barcode']) ? $row['barcode'] : $this->generateBarcode(),
                    'price' => $row['price'],
                    'sale_price' => $row['sale_price'] ?? null,
                    'cost_price' => $row['cost_price'],
                    'attributes' => $row['attributes'] ?? [],
                    'is_active' => (bool) ($row['is_active'] ?? true),
                    'is_preorder' => (bool) ($row['is_preorder'] ?? false),
                    'preorder_limit' => ($row['is_preorder'] ?? false) ? ($row['preorder_limit'] ?? null) : null,
                ]);

                $qty = (int) ($row['quantity'] ?? 0);
                $threshold = (int) ($row['low_stock_threshold'] ?? config('voxcart.default_low_stock_threshold', 5));

                $inventory = Inventory::query()->create([
                    'product_id' => $product->id,
                    'product_variant_id' => $variant->id,
                    'quantity' => $qty,
                    'low_stock_threshold' => $threshold,
                ]);

                if ($qty > 0) {
                    $unitCost = (float) $variant->cost_price;
                    StockMovement::query()->create([
                        'inventory_id' => $inventory->id,
                        'user_id' => $actor?->id,
                        'type' => 'initial',
                        'quantity_delta' => $qty,
                        'quantity_after' => $qty,
                        'unit_cost' => $unitCost,
                        'total_cost' => round($qty * $unitCost, 2),
                        'reason' => "Initial stock for new variant {$variant->name}",
                    ]);
                }

                $keptIds[] = $variant->id;
            }
        }

        // Deactivate removed variants rather than deleting them to preserve order history
        ProductVariant::query()
            ->where('product_id', $product->id)
            ->whereNotIn('id', $keptIds)
            ->update(['is_active' => false]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function syncMedia(Product $product, array $data): void
    {
        $product->images()->delete();

        $sortOrder = 0;
        $hasPrimary = false;

        $primaryImageUrl = null;
        if (isset($data['image_file']) && $data['image_file'] instanceof UploadedFile) {
            $path = $data['image_file']->store('products/images', 'public');
            $primaryImageUrl = Storage::url($path);
        } elseif (! empty($data['image_url'])) {
            $primaryImageUrl = trim((string) $data['image_url']);
        }

        if ($primaryImageUrl !== null && $primaryImageUrl !== '') {
            ProductImage::query()->create([
                'product_id' => $product->id,
                'url' => $primaryImageUrl,
                'media_type' => 'image',
                'alt_text' => $product->name,
                'is_primary' => true,
                'sort_order' => $sortOrder++,
            ]);
            $hasPrimary = true;
        }

        foreach ($data['gallery_urls'] ?? [] as $url) {
            $trimmed = trim((string) $url);
            if ($trimmed === '' || $trimmed === $primaryImageUrl) {
                continue;
            }

            ProductImage::query()->create([
                'product_id' => $product->id,
                'url' => $trimmed,
                'media_type' => 'image',
                'alt_text' => $product->name,
                'is_primary' => ! $hasPrimary,
                'sort_order' => $sortOrder++,
            ]);
            $hasPrimary = true;
        }

        foreach ($data['gallery_files'] ?? [] as $file) {
            if (! $file instanceof UploadedFile) {
                continue;
            }
            $path = $file->store('products/images', 'public');
            ProductImage::query()->create([
                'product_id' => $product->id,
                'url' => Storage::url($path),
                'media_type' => 'image',
                'alt_text' => $product->name,
                'is_primary' => ! $hasPrimary,
                'sort_order' => $sortOrder++,
            ]);
            $hasPrimary = true;
        }

        $videoUrl = null;
        if (isset($data['video_file']) && $data['video_file'] instanceof UploadedFile) {
            $path = $data['video_file']->store('products/videos', 'public');
            $videoUrl = Storage::url($path);
        } elseif (! empty($data['video_url'])) {
            $videoUrl = trim((string) $data['video_url']);
        }

        if ($videoUrl !== null && $videoUrl !== '') {
            ProductImage::query()->create([
                'product_id' => $product->id,
                'url' => $videoUrl,
                'media_type' => 'video',
                'alt_text' => $product->name.' video',
                'is_primary' => ! $hasPrimary,
                'sort_order' => $sortOrder,
            ]);
        }
    }

    /**
     * @param  array<int, array<string, string>>  $specs
     * @return array<string, string>
     */
    private function normalizeSpecifications(array $specs): array
    {
        $normalized = [];
        foreach ($specs as $item) {
            $key = trim((string) ($item['key'] ?? ''));
            $value = trim((string) ($item['value'] ?? ''));
            if ($key !== '' && $value !== '') {
                $normalized[$key] = $value;
            }
        }

        return $normalized;
    }

    private function generateUniqueSlug(string $name): string
    {
        $base = Str::slug($name);
        if ($base === '') {
            $base = 'product';
        }

        return $base.'-'.Str::lower(Str::random(5));
    }

    private function generateBarcode(): string
    {
        return (string) random_int(100000000000, 999999999999);
    }
}
