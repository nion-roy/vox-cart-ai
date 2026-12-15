<?php

namespace App\Repositories;

use App\Models\ProductAttribute;
use App\Repositories\Contracts\AdminAttributeRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class AdminAttributeRepository implements AdminAttributeRepositoryInterface
{
    public function paginateWithValues(string $search = '', string $status = '', int $perPage = 15): LengthAwarePaginator
    {
        return ProductAttribute::query()
            ->select(['id', 'name', 'slug', 'is_active', 'created_at'])
            ->with(['values:id,product_attribute_id,value'])
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhereHas('values', fn (Builder $vq) => $vq->where('value', 'like', "%{$search}%"));
                });
            })
            ->when($status === 'active', fn (Builder $q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn (Builder $q) => $q->where('is_active', false))
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function getActiveWithValues(): Collection
    {
        return ProductAttribute::query()
            ->select(['id', 'name', 'slug'])
            ->active()
            ->with(['values:id,product_attribute_id,value'])
            ->orderBy('name')
            ->get();
    }
}
