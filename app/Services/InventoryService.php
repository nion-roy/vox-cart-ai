<?php

namespace App\Services;

use App\Models\Inventory;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

class InventoryService
{
    public function getAvailableStock(int $productId, ?int $variantId = null): int
    {
        $inventory = Inventory::query()
            ->where('product_id', $productId)
            ->when($variantId !== null, fn ($q) => $q->where('product_variant_id', $variantId), fn ($q) => $q->whereNull('product_variant_id'))
            ->first();

        return $inventory ? $inventory->available_quantity : 0;
    }

    /**
     * Lock inventory row and deduct stock for a confirmed order item.
     *
     * @throws Throwable
     */
    public function deductForOrder(
        int $productId,
        ?int $variantId,
        int $quantity,
        int $orderId,
        ?User $actor = null,
    ): void {
        $inventory = Inventory::query()
            ->where('product_id', $productId)
            ->when($variantId !== null, fn ($q) => $q->where('product_variant_id', $variantId), fn ($q) => $q->whereNull('product_variant_id'))
            ->lockForUpdate()
            ->first();

        if (! $inventory || $inventory->available_quantity < $quantity) {
            throw new RuntimeException('Insufficient stock available for one or more items.');
        }

        $inventory->quantity -= $quantity;
        $inventory->sold_quantity += $quantity;
        $inventory->save();

        StockMovement::query()->create([
            'inventory_id' => $inventory->id,
            'user_id' => $actor?->id,
            'type' => 'sale',
            'quantity_delta' => -$quantity,
            'quantity_after' => $inventory->quantity,
            'reference_type' => 'order',
            'reference_id' => $orderId,
            'reason' => 'Order placement stock deduction',
        ]);
    }

    /**
     * Restore stock when an order is cancelled.
     */
    public function restoreForOrder(
        int $productId,
        ?int $variantId,
        int $quantity,
        int $orderId,
        ?User $actor = null,
    ): void {
        $inventory = Inventory::query()
            ->where('product_id', $productId)
            ->when($variantId !== null, fn ($q) => $q->where('product_variant_id', $variantId), fn ($q) => $q->whereNull('product_variant_id'))
            ->lockForUpdate()
            ->first();

        if (! $inventory) {
            return;
        }

        $inventory->quantity += $quantity;
        $inventory->sold_quantity = max(0, $inventory->sold_quantity - $quantity);
        $inventory->save();

        StockMovement::query()->create([
            'inventory_id' => $inventory->id,
            'user_id' => $actor?->id,
            'type' => 'return',
            'quantity_delta' => $quantity,
            'quantity_after' => $inventory->quantity,
            'reference_type' => 'order',
            'reference_id' => $orderId,
            'reason' => 'Order cancellation stock restoration',
        ]);
    }

    /**
     * Admin stock adjustment inside a transaction.
     *
     * @throws Throwable
     */
    public function adjustStock(Inventory $inventory, int $delta, string $reason, User $actor): Inventory
    {
        DB::beginTransaction();

        try {
            $locked = Inventory::query()->whereKey($inventory->id)->lockForUpdate()->firstOrFail();
            $newQuantity = $locked->quantity + $delta;

            if ($newQuantity < 0) {
                throw new RuntimeException('Stock quantity cannot become negative.');
            }

            $locked->quantity = $newQuantity;
            $locked->save();

            StockMovement::query()->create([
                'inventory_id' => $locked->id,
                'user_id' => $actor->id,
                'type' => 'adjustment',
                'quantity_delta' => $delta,
                'quantity_after' => $locked->quantity,
                'reason' => $reason,
            ]);

            DB::commit();

            return $locked->fresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
