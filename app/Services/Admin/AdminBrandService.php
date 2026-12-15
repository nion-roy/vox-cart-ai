<?php

namespace App\Services\Admin;

use App\Models\Brand;
use App\Repositories\Contracts\AdminBrandRepositoryInterface;
use App\Services\CatalogService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class AdminBrandService
{
    public function __construct(
        private readonly AdminBrandRepositoryInterface $brandRepository,
        private readonly CatalogService $catalogService,
    ) {}

    public function paginate(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return $this->brandRepository->paginateForAdmin($search, $status, $perPage);
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function createBrand(array $data): Brand
    {
        DB::beginTransaction();

        try {
            $logoUrl = $this->resolveLogoUrl($data);

            $brand = Brand::query()->create([
                'name' => trim((string) $data['name']),
                'slug' => Str::slug((string) $data['name']).'-'.Str::lower(Str::random(4)),
                'logo_url' => $logoUrl,
                'description' => $data['description'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            DB::commit();
            $this->catalogService->clearCatalogCache();

            return $brand;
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
    public function updateBrand(Brand $brand, array $data): Brand
    {
        DB::beginTransaction();

        try {
            $logoUrl = $this->resolveLogoUrl($data, $brand->logo_url);

            $brand->update([
                'name' => trim((string) $data['name']),
                'logo_url' => $logoUrl,
                'description' => $data['description'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            DB::commit();
            $this->catalogService->clearCatalogCache();

            return $brand->fresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteBrand(Brand $brand): void
    {
        DB::beginTransaction();

        try {
            $brand->delete();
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
    private function resolveLogoUrl(array $data, ?string $fallback = null): ?string
    {
        if (isset($data['logo_file']) && $data['logo_file'] instanceof UploadedFile) {
            $path = $data['logo_file']->store('brands', 'public');

            return Storage::url($path);
        }

        if (array_key_exists('logo_url', $data)) {
            $trimmed = trim((string) ($data['logo_url'] ?? ''));

            return $trimmed !== '' ? $trimmed : null;
        }

        return $fallback;
    }
}
