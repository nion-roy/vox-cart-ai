<?php

namespace App\Repositories;

use App\Models\Category;
use App\Repositories\Contracts\AdminCategoryRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class AdminCategoryRepository implements AdminCategoryRepositoryInterface
{
    public function paginateForAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return Category::query()
            ->select(['id', 'parent_id', 'name', 'slug', 'image_url', 'description', 'sort_order', 'is_active', 'is_featured', 'show_in_navbar'])
            ->with('parent:id,name')
            ->withCount('products')
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn (Builder $q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn (Builder $q) => $q->where('is_active', false))
            ->orderBy('sort_order')
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getParentOptions(?int $excludeId = null): Collection
    {
        return Category::query()
            ->select(['id', 'name'])
            ->when($excludeId !== null, fn (Builder $q) => $q->where('id', '!=', $excludeId))
            ->orderBy('name')
            ->get();
    }
}
