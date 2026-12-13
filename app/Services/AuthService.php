<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class AuthService
{
    public function __construct(
        private readonly UserRepositoryInterface $users,
        private readonly AuditService $audit,
    ) {}

    /**
     * Register a new customer account inside a database transaction.
     *
     * @param  array<string, mixed>  $payload
     *
     * @throws Throwable
     */
    public function register(array $payload, Request $request): User
    {
        DB::beginTransaction();

        try {
            $user = $this->users->create([
                'name' => $payload['name'],
                'email' => $payload['email'] ?? null,
                'phone' => $payload['phone'],
                'preferred_language' => 'en',
                'status' => 'active',
                'password' => $payload['password'],
                'last_login_at' => now(),
            ]);

            $this->users->assignRole($user, 'customer');

            $this->audit->log('auth.registered', $user, $user, null, [
                'phone' => $user->phone,
                'email' => $user->email,
            ], $request);

            AdminNotification::query()->create([
                'type' => 'customer',
                'title' => "New Customer: {$user->name}",
                'message' => "{$user->name} ({$user->phone}) registered on VoxCart AI.",
                'payload' => [
                    'user_id' => $user->id,
                    'phone' => $user->phone,
                ],
                'link' => '/admin/customers',
            ]);

            DB::commit();

            Auth::login($user);
            $request->session()->regenerate();

            return $user;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Authenticate an existing user and regenerate session.
     *
     * @throws ValidationException
     */
    public function login(string $identifier, string $password, bool $remember, Request $request): User
    {
        $field = filter_var($identifier, FILTER_VALIDATE_EMAIL) ? 'email' : 'phone';

        if (! Auth::attempt([$field => $identifier, 'password' => $password], $remember)) {
            $this->audit->log('auth.login_failed', null, null, null, ['identifier' => $identifier], $request);

            throw ValidationException::withMessages([
                'email' => __('auth.failed'),
            ]);
        }

        /** @var User $user */
        $user = Auth::user();

        if ($user->status !== 'active') {
            Auth::logout();

            throw ValidationException::withMessages([
                'email' => 'Your account is currently inactive. Please contact support.',
            ]);
        }

        $request->session()->regenerate();
        $user->forceFill(['last_login_at' => now()])->saveQuietly();
        $user->loadMissing('roles:id,slug');
        $this->audit->log('auth.logged_in', $user, $user, null, null, $request);

        return $user;
    }

    public function logout(Request $request): void
    {
        $user = $request->user();
        if ($user) {
            $this->audit->log('auth.logged_out', $user, $user, null, null, $request);
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }
}
