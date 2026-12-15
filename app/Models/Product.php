<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'category_id',
        'brand_id',
        'name',
        'slug',
        'sku',
        'barcode',
        'product_type',
        'short_description',
        'description',
        'specifications',
        'price',
        'sale_price',
        'cost_price',
        'status',
        'is_featured',
        'is_trending',
        'is_preorder',
        'preorder_price',
        'preorder_limit',
        'preorder_release_date',
        'preorder_note',
        'rating_avg',
        'reviews_count',
        'sales_count',
        'views_count',
        'meta_title',
        'meta_description',
    ];

    protected function casts(): array
    {
        return [
            'specifications' => 'array',
            'price' => 'decimal:2',
            'sale_price' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'preorder_price' => 'decimal:2',
            'preorder_limit' => 'integer',
            'preorder_release_date' => 'date',
            'rating_avg' => 'decimal:2',
            'reviews_count' => 'integer',
            'sales_count' => 'integer',
            'views_count' => 'integer',
            'is_featured' => 'boolean',
            'is_trending' => 'boolean',
            'is_preorder' => 'boolean',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class);
    }

    public function images(): HasMany
    {
        return $this->hasMany(ProductImage::class)->orderByDesc('is_primary')->orderBy('sort_order');
    }

    public function variants(): HasMany
    {
        return $this->hasMany(ProductVariant::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(ProductReview::class);
    }

    public function inventory(): HasOne
    {
        return $this->hasOne(Inventory::class)->whereNull('product_variant_id');
    }

    public function inventories(): HasMany
    {
        return $this->hasMany(Inventory::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('is_featured', true);
    }

    public function scopeTrending(Builder $query): Builder
    {
        return $query->where('is_trending', true);
    }

    public function scopePreorder(Builder $query): Builder
    {
        return $query->where('is_preorder', true);
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('product_type', $type);
    }

    public function scopeInStock(Builder $query): Builder
    {
        return $query->whereHas('inventories', function (Builder $q): void {
            $q->whereRaw('(quantity - reserved_quantity) > 0');
        });
    }

    public function scopeSearch(Builder $query, ?string $term): Builder
    {
        if (! $term) {
            return $query;
        }

        $escaped = addcslashes($term, '%_\\');
        $like = '%'.$escaped.'%';

        return $query->where(function (Builder $q) use ($like): void {
            $q->where('name', 'like', $like)
                ->orWhere('sku', 'like', $like)
                ->orWhere('short_description', 'like', $like)
                ->orWhereHas('brand', fn (Builder $b) => $b->where('name', 'like', $like))
                ->orWhereHas('category', fn (Builder $c) => $c->where('name', 'like', $like));
        });
    }

    public function getEffectivePriceAttribute(): float
    {
        return (float) ($this->sale_price !== null && (float) $this->sale_price > 0 ? $this->sale_price : $this->price);
    }

    public function getUnitProfitAttribute(): float
    {
        return round($this->effective_price - (float) $this->cost_price, 2);
    }

    public function getProfitMarginPercentAttribute(): float
    {
        $selling = $this->effective_price;
        if ($selling <= 0) {
            return 0.0;
        }

        return round((($selling - (float) $this->cost_price) / $selling) * 100, 2);
    }
}
