<?php

namespace App\Repositories\Contracts;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface AdminCategoryRepositoryInterface
{
    public function paginateForAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator;

    /**
     * @return Collection<int, \App\Models\Category>
     */
    public function getParentOptions(?int $excludeId = null): Collection;
}
