<?php

namespace App\Repositories;

use App\Models\Role;
use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;

class UserRepository implements UserRepositoryInterface
{
    public function findById(int $id): ?User
    {
        return User::query()
            ->select(['id', 'name', 'email', 'phone', 'preferred_language', 'status', 'email_verified_at', 'last_login_at'])
            ->with('roles:id,name,slug')
            ->find($id);
    }

    public function findByEmail(string $email): ?User
    {
        return User::query()
            ->where('email', $email)
            ->with('roles:id,name,slug')
            ->first();
    }

    public function create(array $data): User
    {
        return User::query()->create($data);
    }

    public function update(User $user, array $data): User
    {
        $user->update($data);

        return $user->fresh(['roles:id,name,slug']);
    }

    public function assignRole(User $user, string $roleSlug): void
    {
        $role = Role::query()->where('slug', $roleSlug)->first();
        if ($role) {
            $user->roles()->syncWithoutDetaching([$role->id]);
        }
    }
}
