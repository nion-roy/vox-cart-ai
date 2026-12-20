<?php

namespace App\Repositories\Contracts;

use App\Models\BlogPost;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;

interface BlogPostRepositoryInterface
{
    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 15): LengthAwarePaginator;

    /**
     * @return Collection<int, BlogPost>
     */
    public function listPublished(int $limit = 30): Collection;

    public function findPublishedBySlug(string $slug): ?BlogPost;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): BlogPost;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(BlogPost $post, array $data): BlogPost;

    public function incrementViewCount(BlogPost $post): void;

    public function delete(BlogPost $post): void;
}
