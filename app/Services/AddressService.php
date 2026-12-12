<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserAddress;
use App\Repositories\Contracts\AddressRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Throwable;

class AddressService
{
    public function __construct(
        private readonly AddressRepositoryInterface $addresses,
    ) {}

    /**
     * @return Collection<int, UserAddress>
     */
    public function listForUser(User $user): Collection
    {
        return $this->addresses->listForUser($user);
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function create(User $user, array $data): UserAddress
    {
        DB::beginTransaction();

        try {
            if (! empty($data['is_default_shipping'])) {
                $this->addresses->clearDefaultShipping($user);
            }

            if (! empty($data['is_default_billing'])) {
                $this->addresses->clearDefaultBilling($user);
            }

            $address = $this->addresses->createForUser($user, $data);

            DB::commit();

            return $address;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function update(User $user, UserAddress $address, array $data): UserAddress
    {
        DB::beginTransaction();

        try {
            if (! empty($data['is_default_shipping'])) {
                $this->addresses->clearDefaultShipping($user, $address->id);
            }

            if (! empty($data['is_default_billing'])) {
                $this->addresses->clearDefaultBilling($user, $address->id);
            }

            $updated = $this->addresses->update($address, $data);

            DB::commit();

            return $updated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function delete(UserAddress $address): void
    {
        $this->addresses->delete($address);
    }
}
