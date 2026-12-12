<?php

namespace App\Repositories\Contracts;

use App\Models\User;
use App\Models\UserAddress;
use Illuminate\Database\Eloquent\Collection;

interface AddressRepositoryInterface
{
    /**
     * @return Collection<int, UserAddress>
     */
    public function listForUser(User $user): Collection;

    public function findForUser(User $user, int $addressId): ?UserAddress;

    /**
     * @param  array<string, mixed>  $data
     */
    public function createForUser(User $user, array $data): UserAddress;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(UserAddress $address, array $data): UserAddress;

    public function clearDefaultShipping(User $user, ?int $exceptId = null): void;

    public function clearDefaultBilling(User $user, ?int $exceptId = null): void;

    public function delete(UserAddress $address): void;
}
