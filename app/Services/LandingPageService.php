<?php

namespace App\Services;

use App\Models\LandingPage;
use App\Repositories\Contracts\LandingPageRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class LandingPageService
{
    public function __construct(
        private readonly LandingPageRepositoryInterface $pages,
    ) {}

    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return $this->pages->paginateAdmin($search, $status, $perPage);
    }

    public function findPublishedBySlug(string $slug): ?LandingPage
    {
        return Cache::remember(
            "landing_page.{$slug}",
            300,
            fn () => $this->pages->findPublishedBySlug($slug)
        );
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function create(array $data): LandingPage
    {
        DB::beginTransaction();

        try {
            $baseSlug = ! empty($data['slug']) ? (string) $data['slug'] : (string) $data['title'];
            $slug = $this->generateUniqueSlug($baseSlug);

            $page = $this->pages->create([
                'title' => trim((string) $data['title']),
                'slug' => $slug,
                'meta_description' => ! empty($data['meta_description']) ? trim((string) $data['meta_description']) : null,
                'sections' => array_values($data['sections'] ?? []),
                'is_published' => (bool) ($data['is_published'] ?? true),
            ]);

            Cache::forget("landing_page.{$page->slug}");
            DB::commit();

            return $page;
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
    public function update(LandingPage $page, array $data): LandingPage
    {
        DB::beginTransaction();

        try {
            $oldSlug = $page->slug;
            $baseSlug = ! empty($data['slug']) ? (string) $data['slug'] : (string) $data['title'];
            $slug = $this->generateUniqueSlug($baseSlug, $page->id);

            $updated = $this->pages->update($page, [
                'title' => trim((string) $data['title']),
                'slug' => $slug,
                'meta_description' => ! empty($data['meta_description']) ? trim((string) $data['meta_description']) : null,
                'sections' => array_values($data['sections'] ?? []),
                'is_published' => (bool) ($data['is_published'] ?? false),
            ]);

            Cache::forget("landing_page.{$oldSlug}");
            Cache::forget("landing_page.{$updated->slug}");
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
    public function delete(LandingPage $page): void
    {
        DB::beginTransaction();

        try {
            $slug = $page->slug;
            $this->pages->delete($page);
            Cache::forget("landing_page.{$slug}");
            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    private function generateUniqueSlug(string $source, ?int $ignoreId = null): string
    {
        $base = Str::slug($source) ?: 'landing-page';
        $slug = $base;
        $counter = 2;

        while ($this->pages->slugExists($slug, $ignoreId)) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
