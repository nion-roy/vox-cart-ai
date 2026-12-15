<?php

namespace App\Services\Admin;

use App\Models\Category;
use App\Repositories\Contracts\AdminCategoryRepositoryInterface;
use App\Services\CatalogService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class AdminCategoryService
{
    public function __construct(
        private readonly AdminCategoryRepositoryInterface $categoryRepository,
        private readonly CatalogService $catalogService,
    ) {}

    public function paginate(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return $this->categoryRepository->paginateForAdmin($search, $status, $perPage);
    }

    /**
     * @return Collection<int, Category>
     */
    public function getParentOptions(?int $excludeId = null): Collection
    {
        return $this->categoryRepository->getParentOptions($excludeId);
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function createCategory(array $data): Category
    {
        DB::beginTransaction();

        try {
            $imageUrl = $this->resolveImageUrl($data);

            $category = Category::query()->create([
                'parent_id' => ! empty($data['parent_id']) ? (int) $data['parent_id'] : null,
                'name' => trim((string) $data['name']),
                'slug' => Str::slug((string) $data['name']).'-'.Str::lower(Str::random(4)),
                'image_url' => $imageUrl,
                'description' => $data['description'] ?? null,
                'sort_order' => (int) ($data['sort_order'] ?? 0),
                'is_featured' => (bool) ($data['is_featured'] ?? false),
                'show_in_navbar' => (bool) ($data['show_in_navbar'] ?? true),
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            DB::commit();
            $this->catalogService->clearCatalogCache();

            return $category;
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
    public function updateCategory(Category $category, array $data): Category
    {
        DB::beginTransaction();

        try {
            $imageUrl = $this->resolveImageUrl($data, $category->image_url);

            $category->update([
                'parent_id' => ! empty($data['parent_id']) && (int) $data['parent_id'] !== $category->id
                    ? (int) $data['parent_id']
                    : null,
                'name' => trim((string) $data['name']),
                'image_url' => $imageUrl,
                'description' => $data['description'] ?? null,
                'sort_order' => (int) ($data['sort_order'] ?? 0),
                'is_featured' => (bool) ($data['is_featured'] ?? false),
                'show_in_navbar' => (bool) ($data['show_in_navbar'] ?? false),
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            DB::commit();
            $this->catalogService->clearCatalogCache();

            return $category->fresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteCategory(Category $category): void
    {
        DB::beginTransaction();

        try {
            $category->delete();
            DB::commit();
            $this->catalogService->clearCatalogCache();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function resolveImageUrl(array $data, ?string $fallback = null): ?string
    {
        if (isset($data['image_file']) && $data['image_file'] instanceof UploadedFile) {
            $path = $data['image_file']->store('categories', 'public');

            return Storage::url($path);
        }

        if (array_key_exists('image_url', $data)) {
            $trimmed = trim((string) ($data['image_url'] ?? ''));

            return $trimmed !== '' ? $trimmed : null;
        }

        return $fallback;
    }
}
