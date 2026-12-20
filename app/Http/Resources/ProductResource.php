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
            ? ($this->images->where('media_type', '!=', 'video')->firstWhere('is_primary', true)?->url
                ?? $this->images->where('media_type', '!=', 'video')->first()?->url
                ?? $this->images->first()?->url)
            : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'sku' => $this->sku,
            'product_type' => $this->product_type,
            'short_description' => $this->short_description,
            'description' => $this->when(isset($this->description), $this->description),
            'specifications' => $this->when(isset($this->specifications), $this->specifications),
            'price' => (float) $this->price,
            'sale_price' => $this->sale_price !== null ? (float) $this->sale_price : null,
            'effective_price' => $this->effective_price,
            'is_featured' => (bool) $this->is_featured,
            'is_preorder' => (bool) $this->is_preorder,
            'preorder_price' => $this->preorder_price !== null ? (float) $this->preorder_price : null,
            'preorder_release_date' => $this->preorder_release_date?->format('Y-m-d'),
            'rating_avg' => (float) $this->rating_avg,
            'reviews_count' => (int) $this->reviews_count,
            'views_count' => (int) ($this->views_count ?? 0),
            'available_stock' => $availableStock,
            'primary_image' => $primaryImage,
            'category' => $this->whenLoaded('category', fn () => [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ]),
            'brand' => $this->whenLoaded('brand', fn () => [
                'id' => $this->brand->id,
                'name' => $this->brand->name,
                'slug' => $this->brand->slug,
            ]),
            'images' => $this->whenLoaded('images', fn () => $this->images->map(fn ($img) => [
                'id' => $img->id,
                'url' => $img->url,
                'media_type' => $img->media_type ?? 'image',
                'alt_text' => $img->alt_text,
                'is_primary' => (bool) $img->is_primary,
            ])),
            'variants' => $this->whenLoaded('variants', function () {
                if ($this->product_type !== 'variable') {
                    return [];
                }

                return $this->variants->map(fn ($v) => [
                    'id' => $v->id,
                    'sku' => $v->sku,
                    'name' => $v->name,
                    'price' => (float) $v->price,
                    'sale_price' => $v->sale_price !== null ? (float) $v->sale_price : null,
                    'attributes' => $v->attributes ?? [],
                    'available_stock' => $v->inventory ? $v->inventory->available_quantity : 0,
                ]);
            }),
            'reviews' => $this->whenLoaded('reviews', fn () => $this->reviews->map(fn ($r) => [
                'id' => $r->id,
                'rating' => (int) $r->rating,
                'title' => $r->title,
                'comment' => $r->comment,
                'admin_reply' => $r->admin_reply,
                'replied_at' => $r->replied_at?->format('M d, Y'),
                'is_verified_purchase' => (bool) $r->is_verified_purchase,
                'author_name' => $r->user?->name ?? 'Verified Customer',
                'created_at' => $r->created_at?->format('M d, Y'),
            ])),
        ];
    }
}
