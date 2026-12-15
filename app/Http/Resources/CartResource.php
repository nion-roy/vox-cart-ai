<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Cart */
class CartResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'coupon_code' => $this->coupon?->code,
            'items_count' => (int) $this->items->sum('quantity'),
            'subtotal' => (float) $this->subtotal,
            'discount_amount' => (float) $this->discount_amount,
            'shipping_charge' => (float) $this->shipping_charge,
            'tax_amount' => (float) $this->tax_amount,
            'grand_total' => (float) $this->grand_total,
            'items' => $this->items->map(function ($item) {
                $primaryImage = $item->product->images->firstWhere('is_primary', true)?->url
                    ?? $item->product->images->first()?->url;

                $available = $item->variant?->inventory
                    ? $item->variant->inventory->available_quantity
                    : (int) $item->product->inventories->whereNull('product_variant_id')->sum('available_quantity');

                return [
                    'id' => $item->id,
                    'product_id' => $item->product_id,
                    'product_variant_id' => $item->product_variant_id,
                    'name' => $item->product->name,
                    'slug' => $item->product->slug,
                    'sku' => $item->variant?->sku ?? $item->product->sku,
                    'variant_name' => $item->variant?->name,
                    'variant_attributes' => $item->variant?->attributes ?? null,
                    'image_url' => $primaryImage,
                    'unit_price' => (float) $item->unit_price,
                    'quantity' => (int) $item->quantity,
                    'line_total' => (float) $item->line_total,
                    'available_stock' => $available,
                ];
            })->values(),
        ];
    }
}
