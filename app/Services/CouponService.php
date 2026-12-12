<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class CouponService
{
    /**
     * Validate a coupon code and calculate the exact discount amount.
     *
     * @throws ValidationException
     */
    public function validateAndCalculate(string $code, float $subtotal, ?User $user = null): array
    {
        $coupon = Coupon::query()
            ->active()
            ->where('code', strtoupper(trim($code)))
            ->first();

        if (! $coupon) {
            throw ValidationException::withMessages(['coupon_code' => 'Invalid or inactive coupon code.']);
        }

        if ($coupon->starts_at && $coupon->starts_at->isFuture()) {
            throw ValidationException::withMessages(['coupon_code' => 'This coupon is not active yet.']);
        }

        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            throw ValidationException::withMessages(['coupon_code' => 'This coupon has expired.']);
        }

        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
            throw ValidationException::withMessages(['coupon_code' => 'This coupon has reached its usage limit.']);
        }

        if ($user && $coupon->per_user_limit > 0) {
            $userCount = $coupon->usages()->where('user_id', $user->id)->count();
            if ($userCount >= $coupon->per_user_limit) {
                throw ValidationException::withMessages(['coupon_code' => 'You have already used this coupon.']);
            }
        }

        if ($subtotal < (float) $coupon->min_order_amount) {
            throw ValidationException::withMessages([
                'coupon_code' => 'Minimum order amount of '.number_format((float) $coupon->min_order_amount, 2).' is required.',
            ]);
        }

        $discount = $coupon->type === 'percentage'
            ? round($subtotal * ((float) $coupon->value / 100), 2)
            : min($subtotal, (float) $coupon->value);

        if ($coupon->max_discount_amount !== null) {
            $discount = min($discount, (float) $coupon->max_discount_amount);
        }

        return [
            'coupon' => $coupon,
            'discount' => round(max(0, $discount), 2),
        ];
    }
}
