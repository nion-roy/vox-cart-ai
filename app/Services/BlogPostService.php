<?php

namespace App\Services;

use App\Models\BlogPost;
use App\Repositories\Contracts\BlogPostRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class BlogPostService
{
    public const CACHE_KEY = 'website.blog_posts';

    public function __construct(
        private readonly BlogPostRepositoryInterface $posts,
    ) {}

    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 15): LengthAwarePaginator
    {
        return $this->posts->paginateAdmin($search, $status, $perPage);
    }

    /**
     * @return Collection<int, BlogPost>
     */
    public function listPublished(int $limit = 30): Collection
    {
        return Cache::remember(self::CACHE_KEY, 300, fn () => $this->posts->listPublished($limit));
    }

    public function findPublishedBySlug(string $slug): ?BlogPost
    {
        return $this->posts->findPublishedBySlug($slug);
    }

    public function recordView(BlogPost $post): void
    {
        $this->posts->incrementViewCount($post);
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function create(array $data, ?UploadedFile $imageFile = null): BlogPost
    {
        DB::beginTransaction();

        try {
            $slug = $this->generateUniqueSlug((string) $data['title']);
            $isPublished = (bool) ($data['is_published'] ?? true);
            $imageUrl = $imageFile
                ? '/storage/'.$imageFile->store('blog', 'public')
                : (! empty($data['image_url']) ? trim((string) $data['image_url']) : null);

            $post = $this->posts->create([
                'title' => trim((string) $data['title']),
                'slug' => $slug,
                'tag' => ! empty($data['tag']) ? trim((string) $data['tag']) : null,
                'excerpt' => ! empty($data['excerpt']) ? trim((string) $data['excerpt']) : null,
                'content' => $data['content'] ?? null,
                'image_url' => $imageUrl,
                'is_published' => $isPublished,
                'published_at' => $isPublished ? now() : null,
            ]);

            Cache::forget(self::CACHE_KEY);
            DB::commit();

            return $post;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function update(BlogPost $post, array $data, ?UploadedFile $imageFile = null): BlogPost
    {
        DB::beginTransaction();

        try {
            $isPublished = (bool) ($data['is_published'] ?? $post->is_published);
            $slug = $post->title !== trim((string) $data['title'])
                ? $this->generateUniqueSlug((string) $data['title'], $post->id)
                : $post->slug;
            $imageUrl = $imageFile
                ? '/storage/'.$imageFile->store('blog', 'public')
                : (! empty($data['image_url']) ? trim((string) $data['image_url']) : null);

            $updated = $this->posts->update($post, [
                'title' => trim((string) $data['title']),
                'slug' => $slug,
                'tag' => ! empty($data['tag']) ? trim((string) $data['tag']) : null,
                'excerpt' => ! empty($data['excerpt']) ? trim((string) $data['excerpt']) : null,
                'content' => $data['content'] ?? null,
                'image_url' => $imageUrl,
                'is_published' => $isPublished,
                'published_at' => $isPublished ? ($post->published_at ?? now()) : null,
            ]);

            Cache::forget(self::CACHE_KEY);
            DB::commit();

            return $updated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function delete(BlogPost $post): void
    {
        DB::beginTransaction();

        try {
            $this->posts->delete($post);
            Cache::forget(self::CACHE_KEY);
            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    private function generateUniqueSlug(string $title, ?int $ignoreId = null): string
    {
        $base = Str::slug($title) ?: 'post';
        $slug = $base;
        $suffix = 1;

        while (
            BlogPost::query()
                ->when($ignoreId !== null, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->where('slug', $slug)
                ->exists()
        ) {
            $slug = "{$base}-{$suffix}";
            $suffix++;
        }

        return $slug;
    }
}
