<?php

namespace App\Services;

use App\Models\PhoneOtp;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class OtpService
{
    public const RESEND_COOLDOWN_SECONDS = 120;

    public const OTP_EXPIRY_MINUTES = 5;

    public const MAX_ATTEMPTS = 3;

    public const LOCKOUT_HOURS = 24;

    /**
     * Generate and dispatch a 5-digit OTP for password reset.
     *
     * @throws ValidationException
     * @throws Throwable
     */
    public function sendPasswordResetOtp(string $phone): string
    {
        $user = User::query()
            ->select(['id', 'phone', 'forgot_password_attempts', 'forgot_password_blocked_until'])
            ->where('phone', $phone)
            ->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'phone' => 'No account found with this phone number.',
            ]);
        }

        $this->ensureNotBlocked($user, 'phone');

        $latestOtp = PhoneOtp::query()
            ->select(['id', 'resend_available_at'])
            ->forPhone($phone, 'password_reset')
            ->unverified()
            ->latest('id')
            ->first();

        if ($latestOtp) {
            $remaining = $latestOtp->remainingResendSeconds();
            if ($remaining > 0) {
                throw ValidationException::withMessages([
                    'phone' => "Please wait {$remaining} seconds before requesting a new OTP.",
                ]);
            }
        }

        $recentRequestsCount = PhoneOtp::query()
            ->forPhone($phone, 'password_reset')
            ->where('created_at', '>=', now()->subHours(self::LOCKOUT_HOURS))
            ->count();

        if ($recentRequestsCount >= self::MAX_ATTEMPTS) {
            $user->forceFill([
                'forgot_password_blocked_until' => now()->addHours(self::LOCKOUT_HOURS),
            ])->save();

            throw ValidationException::withMessages([
                'phone' => 'You have exceeded 3 forgot password attempts. Please try again after 24 hours.',
            ]);
        }

        $otp = (string) random_int(10000, 99999);

        DB::beginTransaction();

        try {
            PhoneOtp::query()
                ->forPhone($phone, 'password_reset')
                ->unverified()
                ->update(['expires_at' => now()->subSecond()]);

            PhoneOtp::query()->create([
                'phone' => $phone,
                'purpose' => 'password_reset',
                'otp_hash' => Hash::make($otp),
                'attempts' => 0,
                'resend_available_at' => now()->addSeconds(self::RESEND_COOLDOWN_SECONDS),
                'expires_at' => now()->addMinutes(self::OTP_EXPIRY_MINUTES),
            ]);

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }

        // Log OTP in local/log SMS mode; in production integrate configured SMS gateway.
        if (config('app.env') !== 'production' || env('SMS_DRIVER', 'log') === 'log') {
            Log::info('VoxCart 5-digit Password Reset OTP', [
                'phone' => $phone,
                'otp' => $otp,
            ]);
        }

        return $otp;
    }

    /**
     * Verify 5-digit OTP and update user password inside a transaction.
     *
     * @throws Throwable
     */
    public function resetPasswordWithOtp(string $phone, string $otp, string $newPassword): void
    {
        DB::beginTransaction();

        try {
            $user = User::query()
                ->where('phone', $phone)
                ->lockForUpdate()
                ->first();

            if (! $user) {
                throw ValidationException::withMessages([
                    'otp' => 'No account found with this phone number.',
                ]);
            }

            $this->ensureNotBlocked($user, 'otp');

            $record = PhoneOtp::query()
                ->forPhone($phone, 'password_reset')
                ->unverified()
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if (! $record) {
                throw ValidationException::withMessages([
                    'otp' => 'No active OTP found. Please request a new 5-digit OTP.',
                ]);
            }

            if ($record->expires_at->isPast()) {
                throw ValidationException::withMessages([
                    'otp' => 'This OTP has expired. Please request a new 5-digit OTP.',
                ]);
            }

            if ($record->attempts >= self::MAX_ATTEMPTS) {
                throw ValidationException::withMessages([
                    'otp' => 'Too many invalid attempts. Please wait before trying again.',
                ]);
            }

            if (! Hash::check($otp, $record->otp_hash)) {
                $record->increment('attempts');
                $newUserAttempts = $user->forgot_password_attempts + 1;

                if ($newUserAttempts >= self::MAX_ATTEMPTS) {
                    $user->forceFill([
                        'forgot_password_attempts' => $newUserAttempts,
                        'forgot_password_blocked_until' => now()->addHours(self::LOCKOUT_HOURS),
                    ])->save();

                    DB::commit();

                    throw ValidationException::withMessages([
                        'otp' => 'Too many incorrect OTP attempts. Forgot password is blocked for 24 hours.',
                    ]);
                }

                $user->forceFill([
                    'forgot_password_attempts' => $newUserAttempts,
                ])->save();

                DB::commit();

                $remaining = self::MAX_ATTEMPTS - $newUserAttempts;
                throw ValidationException::withMessages([
                    'otp' => "The 5-digit OTP code is incorrect. {$remaining} attempt(s) remaining before a 24-hour block.",
                ]);
            }

            $user->forceFill([
                'password' => Hash::make($newPassword),
                'forgot_password_attempts' => 0,
                'forgot_password_blocked_until' => null,
            ])->save();

            $record->update(['verified_at' => now()]);

            DB::commit();
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Enforce 24-hour lockout if exceeded 3 tries, and auto-reactivate once expired.
     *
     * @throws ValidationException
     */
    private function ensureNotBlocked(User $user, string $errorField): void
    {
        if (! $user->forgot_password_blocked_until) {
            return;
        }

        if ($user->forgot_password_blocked_until->isFuture()) {
            $remainingSeconds = max(60, $user->forgot_password_blocked_until->timestamp - now()->timestamp);
            $hours = intdiv($remainingSeconds, 3600);
            $minutes = intdiv($remainingSeconds % 3600, 60);

            throw ValidationException::withMessages([
                $errorField => "Too many forgot password attempts. Blocked for 24 hours (try again in {$hours}h {$minutes}m).",
            ]);
        }

        // Auto-reactivate after 24-hour block expires
        $user->forceFill([
            'forgot_password_attempts' => 0,
            'forgot_password_blocked_until' => null,
        ])->save();
    }
}
