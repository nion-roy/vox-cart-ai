<?php

namespace App\Repositories\Contracts;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface AdminAttributeRepositoryInterface
{
    public function paginateWithValues(string $search = '', string $status = '', int $perPage = 15): LengthAwarePaginator;

    /**
     * @return Collection<int, \App\Models\ProductAttribute>
     */
    public function getActiveWithValues(): Collection;
}
