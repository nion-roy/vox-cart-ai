<?php

namespace App\Repositories\Eloquent;

use App\Models\LandingPage;
use App\Repositories\Contracts\LandingPageRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class LandingPageRepository implements LandingPageRepositoryInterface
{
    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return LandingPage::query()
            ->select(['id', 'title', 'slug', 'meta_description', 'sections', 'is_published', 'created_at', 'updated_at'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->when($status === 'published', fn ($q) => $q->published())
            ->when($status === 'draft', fn ($q) => $q->where('is_published', false))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function findPublishedBySlug(string $slug): ?LandingPage
    {
        return LandingPage::query()
            ->published()
            ->select(['id', 'title', 'slug', 'meta_description', 'sections', 'is_published', 'updated_at'])
            ->where('slug', $slug)
            ->first();
    }

    public function slugExists(string $slug, ?int $ignoreId = null): bool
    {
        return LandingPage::query()
            ->where('slug', $slug)
            ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->exists();
    }

    public function create(array $data): LandingPage
    {
        return LandingPage::query()->create($data);
    }

    public function update(LandingPage $page, array $data): LandingPage
    {
        $page->update($data);

        return $page->refresh();
    }

    public function delete(LandingPage $page): void
    {
        $page->delete();
    }
}
