<?php

namespace App\Repositories;

use App\Models\User;
use App\Models\UserAddress;
use App\Repositories\Contracts\AddressRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;

class AddressRepository implements AddressRepositoryInterface
{
    public function listForUser(User $user): Collection
    {
        return $user->addresses()
            ->select([
                'id',
                'user_id',
                'label',
                'recipient_name',
                'phone',
                'address_line_1',
                'address_line_2',
                'area',
                'city',
                'district',
                'postal_code',
                'country',
                'is_default_shipping',
                'is_default_billing',
            ])
            ->orderByDesc('is_default_shipping')
            ->latest('id')
            ->get();
    }

    public function findForUser(User $user, int $addressId): ?UserAddress
    {
        return $user->addresses()->whereKey($addressId)->first();
    }

    public function createForUser(User $user, array $data): UserAddress
    {
        return $user->addresses()->create($data);
    }

    public function update(UserAddress $address, array $data): UserAddress
    {
        $address->update($data);

        return $address->fresh();
    }

    public function clearDefaultShipping(User $user, ?int $exceptId = null): void
    {
        $query = $user->addresses()->where('is_default_shipping', true);
        if ($exceptId !== null) {
            $query->whereKeyNot($exceptId);
        }
        $query->update(['is_default_shipping' => false]);
    }

    public function clearDefaultBilling(User $user, ?int $exceptId = null): void
    {
        $query = $user->addresses()->where('is_default_billing', true);
        if ($exceptId !== null) {
            $query->whereKeyNot($exceptId);
        }
        $query->update(['is_default_billing' => false]);
    }

    public function delete(UserAddress $address): void
    {
        $address->delete();
    }
}
