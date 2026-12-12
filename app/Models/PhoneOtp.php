<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class PhoneOtp extends Model
{
    protected $fillable = [
        'phone',
        'purpose',
        'otp_hash',
        'attempts',
        'resend_available_at',
        'expires_at',
        'verified_at',
    ];

    protected function casts(): array
    {
        return [
            'resend_available_at' => 'datetime',
            'expires_at' => 'datetime',
            'verified_at' => 'datetime',
        ];
    }

    public function scopeForPhone(Builder $query, string $phone, string $purpose = 'password_reset'): Builder
    {
        return $query->where('phone', $phone)->where('purpose', $purpose);
    }

    public function scopeUnverified(Builder $query): Builder
    {
        return $query->whereNull('verified_at');
    }

    public function remainingResendSeconds(): int
    {
        if (! $this->resend_available_at) {
            return 0;
        }

        return max(0, $this->resend_available_at->timestamp - now()->timestamp);
    }
}
