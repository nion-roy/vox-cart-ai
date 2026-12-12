<?php

namespace App\Services;

use App\Models\Order;
use App\Models\OrderStatusHistory;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class OrderService
{
    public function __construct(
        private readonly InventoryService $inventoryService,
    ) {}

    public function listForUser(User $user, int $perPage = 10): LengthAwarePaginator
    {
        return Order::query()
            ->where('user_id', $user->id)
            ->with(['items:id,order_id,product_name,variant_name,unit_price,quantity,line_total', 'shipment'])
            ->latest('id')
            ->paginate($perPage);
    }

    public function findForUser(User $user, string $orderNumber): ?Order
    {
        return Order::query()
            ->where('user_id', $user->id)
            ->where('order_number', $orderNumber)
            ->with(['items', 'addresses', 'statusHistories', 'shipment'])
            ->first();
    }

    /**
     * Transition order status safely using Order::VALID_TRANSITIONS.
     *
     * @throws Throwable
     */
    public function transitionStatus(Order $order, string $targetStatus, ?User $actor = null, ?string $note = null): Order
    {
        if (! $order->canTransitionTo($targetStatus)) {
            throw ValidationException::withMessages([
                'status' => "Cannot transition order from {$order->status} to {$targetStatus}.",
            ]);
        }

        DB::beginTransaction();

        try {
            $previousStatus = $order->status;
            $updates = ['status' => $targetStatus];

            if ($targetStatus === 'confirmed' && ! $order->confirmed_at) {
                $updates['confirmed_at'] = now();
            }

            if ($targetStatus === 'cancelled') {
                $updates['cancelled_at'] = now();
                $updates['cancellation_reason'] = $note;

                foreach ($order->items as $item) {
                    if ($item->product_id) {
                        $this->inventoryService->restoreForOrder(
                            $item->product_id,
                            $item->product_variant_id,
                            $item->quantity,
                            $order->id,
                            $actor,
                        );
                    }
                }
            }

            $order->update($updates);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'changed_by' => $actor?->id,
                'from_status' => $previousStatus,
                'to_status' => $targetStatus,
                'note' => $note,
            ]);

            DB::commit();

            return $order->fresh(['items', 'addresses', 'statusHistories', 'shipment']);
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
