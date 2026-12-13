<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CheckoutLead extends Model
{
    protected $fillable = [
        'user_id',
        'guest_token',
        'customer_name',
        'customer_phone',
        'customer_email',
        'address_line_1',
        'district',
        'city',
        'cart_items',
        'cart_total',
        'status',
        'converted_order_id',
        'last_activity_at',
    ];

    protected function casts(): array
    {
        return [
            'cart_items' => 'array',
            'cart_total' => 'decimal:2',
            'last_activity_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function convertedOrder(): BelongsTo
    {
        return $this->belongsTo(Order::class, 'converted_order_id');
    }

    public function scopeIncomplete(Builder $query): Builder
    {
        return $query->where('status', 'incomplete');
    }
}
