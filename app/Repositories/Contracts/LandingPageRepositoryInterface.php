<?php

namespace App\Repositories\Contracts;

use App\Models\LandingPage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface LandingPageRepositoryInterface
{
    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator;

    public function findPublishedBySlug(string $slug): ?LandingPage;

    public function slugExists(string $slug, ?int $ignoreId = null): bool;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): LandingPage;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(LandingPage $page, array $data): LandingPage;

    public function delete(LandingPage $page): void;
}
