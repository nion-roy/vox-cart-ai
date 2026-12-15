<?php

namespace App\Repositories\Contracts;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface AdminBrandRepositoryInterface
{
    public function paginateForAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator;
}
