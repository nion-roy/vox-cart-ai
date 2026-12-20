<?php

namespace App\Services\AI;

use App\Models\AiConversation;
use App\Models\Cart;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;

class ContextResolver
{
    /**
     * Resolve ordinal/contextual product references using verified database records.
     */
    public function resolveProduct(AiConversation $conversation, ?string $reference): ?Product
    {
        $state = $conversation->context_state ?? [];
        $productIds = $state['last_product_ids'] ?? [];
        $focusedId = $state['last_focused_product_id'] ?? null;

        if ($reference === 'current' && $focusedId) {
            return Product::query()->active()->find($focusedId);
        }

        if (empty($productIds)) {
            return $focusedId ? Product::query()->active()->find($focusedId) : null;
        }

        /** @var Collection<int, Product> $products */
        $products = Product::query()
            ->active()
            ->whereIn('id', $productIds)
            ->get()
            ->sortBy(fn (Product $p) => array_search($p->id, $productIds, true))
            ->values();

        if ($products->isEmpty()) {
            return null;
        }

        if (count($productIds) > 1 && $reference === null && ! $focusedId) {
            return null;
        }

        return match ($reference) {
            'first' => $products->get(0),
            'second' => $products->get(1),
            'third' => $products->get(2),
            'last' => $products->last(),
            'cheapest' => $products->sortBy('effective_price')->first(),
            'most_expensive' => $products->sortByDesc('effective_price')->first(),
            default => $focusedId ? $products->firstWhere('id', $focusedId) ?? $products->first() : $products->first(),
        };
    }

    public function resolveOrder(AiConversation $conversation, ?User $user): ?Order
    {
        if (! $user) {
            return null;
        }

        $lastOrderId = $conversation->context_state['last_order_id'] ?? null;
        if ($lastOrderId) {
            $order = Order::query()->where('user_id', $user->id)->find($lastOrderId);
            if ($order) {
                return $order;
            }
        }

        return Order::query()->where('user_id', $user->id)->latest('id')->first();
    }

    public function resolveCartItem(Cart $cart, ?string $reference)
    {
        $items = $cart->items;
        if ($items->isEmpty()) {
            return null;
        }

        return match ($reference) {
            'first' => $items->first(),
            'second' => $items->get(1),
            default => $items->last(),
        };
    }
}
