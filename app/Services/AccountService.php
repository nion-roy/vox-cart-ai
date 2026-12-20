<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Throwable;

class AccountService
{
    /**
     * Update authenticated user's profile details.
     *
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateProfile(User $user, array $data): User
    {
        DB::beginTransaction();

        try {
            $user->update([
                'name' => trim((string) $data['name']),
                'phone' => ! empty($data['phone']) ? trim((string) $data['phone']) : null,
                'preferred_language' => (string) $data['preferred_language'],
            ]);

            DB::commit();

            return $user->refresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
