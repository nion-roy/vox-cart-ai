<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    public const VALID_TRANSITIONS = [
        'pending' => ['confirmed', 'on_hold', 'processing', 'cancelled'],
        'confirmed' => ['on_hold', 'processing', 'packed', 'cancelled'],
        'on_hold' => ['confirmed', 'processing', 'cancelled'],
        'processing' => ['on_hold', 'packed', 'shipped', 'cancelled'],
        'packed' => ['shipped', 'cancelled'],
        'shipped' => ['out_for_delivery', 'delivered'],
        'out_for_delivery' => ['delivered', 'returned'],
        'delivered' => ['returned', 'refunded'],
        'cancelled' => ['refunded'],
        'returned' => ['refunded'],
        'refunded' => [],
    ];

    protected $fillable = [
        'order_number',
        'idempotency_key',
        'user_id',
        'guest_token',
        'customer_name',
        'customer_email',
        'customer_phone',
        'status',
        'payment_status',
        'payment_method',
        'shipping_method_id',
        'coupon_id',
        'coupon_code',
        'subtotal',
        'discount_amount',
        'shipping_charge',
        'tax_amount',
        'grand_total',
        'notes',
        'follow_up_at',
        'confirmed_at',
        'cancelled_at',
        'cancellation_reason',
    ];

    protected function casts(): array
    {
        return [
            'subtotal' => 'decimal:2',
            'discount_amount' => 'decimal:2',
            'shipping_charge' => 'decimal:2',
            'tax_amount' => 'decimal:2',
            'grand_total' => 'decimal:2',
            'confirmed_at' => 'datetime',
            'cancelled_at' => 'datetime',
            'follow_up_at' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function shippingMethod(): BelongsTo
    {
        return $this->belongsTo(ShippingMethod::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function addresses(): HasMany
    {
        return $this->hasMany(OrderAddress::class);
    }

    public function statusHistories(): HasMany
    {
        return $this->hasMany(OrderStatusHistory::class)->latest('id');
    }

    public function shipment(): HasOne
    {
        return $this->hasOne(Shipment::class)->latestOfMany();
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopePaid(Builder $query): Builder
    {
        return $query->where('payment_status', 'paid');
    }

    public function canTransitionTo(string $targetStatus): bool
    {
        return in_array($targetStatus, self::VALID_TRANSITIONS[$this->status] ?? [], true);
    }
}
