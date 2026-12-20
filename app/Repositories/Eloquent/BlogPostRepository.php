<?php

namespace App\Repositories\Eloquent;

use App\Models\BlogPost;
use App\Repositories\Contracts\BlogPostRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

class BlogPostRepository implements BlogPostRepositoryInterface
{
    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 15): LengthAwarePaginator
    {
        return BlogPost::query()
            ->select(['id', 'title', 'slug', 'tag', 'excerpt', 'content', 'image_url', 'view_count', 'is_published', 'published_at', 'created_at'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%")
                        ->orWhere('tag', 'like', "%{$search}%");
                });
            })
            ->when($status === 'published', fn ($q) => $q->where('is_published', true))
            ->when($status === 'draft', fn ($q) => $q->where('is_published', false))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function listPublished(int $limit = 30): Collection
    {
        return BlogPost::query()
            ->published()
            ->select(['id', 'title', 'slug', 'tag', 'excerpt', 'image_url', 'view_count', 'published_at', 'created_at'])
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function findPublishedBySlug(string $slug): ?BlogPost
    {
        return BlogPost::query()
            ->published()
            ->select(['id', 'title', 'slug', 'tag', 'excerpt', 'content', 'image_url', 'view_count', 'published_at', 'created_at'])
            ->where('slug', $slug)
            ->first();
    }

    public function create(array $data): BlogPost
    {
        return BlogPost::query()->create($data);
    }

    public function update(BlogPost $post, array $data): BlogPost
    {
        $post->update($data);

        return $post->refresh();
    }

    public function incrementViewCount(BlogPost $post): void
    {
        $post->increment('view_count');
    }

    public function delete(BlogPost $post): void
    {
        $post->delete();
    }
}
