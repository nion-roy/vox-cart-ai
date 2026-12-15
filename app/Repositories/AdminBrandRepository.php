<?php

namespace App\Repositories;

use App\Models\Brand;
use App\Repositories\Contracts\AdminBrandRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class AdminBrandRepository implements AdminBrandRepositoryInterface
{
    public function paginateForAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return Brand::query()
            ->select(['id', 'name', 'slug', 'logo_url', 'description', 'is_active'])
            ->withCount('products')
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn (Builder $q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn (Builder $q) => $q->where('is_active', false))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }
}
