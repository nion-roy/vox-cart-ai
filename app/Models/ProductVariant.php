<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ProductVariant extends Model
{
    protected $fillable = [
        'product_id',
        'sku',
        'barcode',
        'name',
        'price',
        'sale_price',
        'cost_price',
        'attributes',
        'is_active',
        'is_preorder',
        'preorder_limit',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'sale_price' => 'decimal:2',
            'cost_price' => 'decimal:2',
            'attributes' => 'array',
            'is_active' => 'boolean',
            'is_preorder' => 'boolean',
            'preorder_limit' => 'integer',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function inventory(): HasOne
    {
        return $this->hasOne(Inventory::class, 'product_variant_id');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function getEffectivePriceAttribute(): float
    {
        return (float) ($this->sale_price !== null && (float) $this->sale_price > 0 ? $this->sale_price : $this->price);
    }

    public function getUnitProfitAttribute(): float
    {
        return round($this->effective_price - (float) $this->cost_price, 2);
    }
}
