<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StockAdjustmentBatch extends Model
{
    protected $fillable = [
        'reference_number',
        'user_id',
        'type',
        'direction',
        'reason',
        'total_items',
        'total_quantity',
        'total_cost',
        'adjusted_at',
    ];

    protected function casts(): array
    {
        return [
            'total_cost' => 'decimal:2',
            'adjusted_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function movements(): HasMany
    {
        return $this->hasMany(StockMovement::class, 'stock_adjustment_batch_id');
    }
}
