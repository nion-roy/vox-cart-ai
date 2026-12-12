<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Product */
class ProductResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $availableStock = $this->relationLoaded('inventories')
            ? (int) $this->inventories->sum(fn ($inv) => max(0, (int) $inv->quantity - (int) $inv->reserved_quantity))
            : 0;

        $primaryImage = $this->relationLoaded('images')
            ? ($this->images->firstWhere('is_primary', true)?->url ?? $this->images->first()?->url)
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'short_description' => $this->short_description,
            'description' => $this->when(isset($this->description), $this->description),
            'specifications' => $this->when(isset($this->specifications), $this->specifications),
            'price' => (float) $this->price,
            'sale_price' => $this->sale_price !== null ? (float) $this->sale_price : null,
            'effective_price' => $this->effective_price,
            'is_featured' => (bool) $this->is_featured,
            'rating_avg' => (float) $this->rating_avg,
            'reviews_count' => (int) $this->reviews_count,
            'available_stock' => $availableStock,
            'primary_image' => $primaryImage,
            'category' => new CategoryResource($this->whenLoaded('category')),
            'brand' => new BrandResource($this->whenLoaded('brand')),
            'images' => $this->whenLoaded('images', fn () => $this->images->map(fn ($img) => [
                'id' => $img->id,
                'url' => $img->url,
                'alt_text' => $img->alt_text,
                'is_primary' => (bool) $img->is_primary,
            ])),
            'variants' => $this->whenLoaded('variants', fn () => $this->variants->map(fn ($v) => [
                'id' => $v->id,
                'sku' => $v->sku,
                'name' => $v->name,
                'price' => (float) $v->price,
                'sale_price' => $v->sale_price !== null ? (float) $v->sale_price : null,
                'attributes' => $v->attributes ?? [],
                'available_stock' => $v->inventory ? $v->inventory->available_quantity : 0,
            ])),
        ];
    }
}
