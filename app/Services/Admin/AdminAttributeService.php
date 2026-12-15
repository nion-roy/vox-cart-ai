<?php

namespace App\Services\Admin;

use App\Models\ProductAttribute;
use App\Models\ProductAttributeValue;
use App\Repositories\Contracts\AdminAttributeRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Throwable;

class AdminAttributeService
{
    public function __construct(
        private readonly AdminAttributeRepositoryInterface $attributeRepository,
    ) {}

    public function paginate(string $search = '', string $status = '', int $perPage = 15): LengthAwarePaginator
    {
        return $this->attributeRepository->paginateWithValues($search, $status, $perPage);
    }

    /**
     * @return Collection<int, ProductAttribute>
     */
    public function getActiveAttributes(): Collection
    {
        return Cache::remember(
            'admin.attributes.active',
            300,
            fn () => $this->attributeRepository->getActiveWithValues()
        );
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function createAttribute(array $data): ProductAttribute
    {
        DB::beginTransaction();

        try {
            $attribute = ProductAttribute::query()->create([
                'name' => trim((string) $data['name']),
                'slug' => Str::slug((string) $data['name']).'-'.Str::lower(Str::random(4)),
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            $this->syncValues($attribute, $data['values'] ?? []);

            DB::commit();
            Cache::forget('admin.attributes.active');

            return $attribute->load('values');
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
    public function updateAttribute(ProductAttribute $attribute, array $data): ProductAttribute
    {
        DB::beginTransaction();

        try {
            $attribute->update([
                'name' => trim((string) $data['name']),
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            $this->syncValues($attribute, $data['values'] ?? []);

            DB::commit();
            Cache::forget('admin.attributes.active');

            return $attribute->fresh('values');
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteAttribute(ProductAttribute $attribute): void
    {
        DB::beginTransaction();

        try {
            $attribute->delete();
            DB::commit();
            Cache::forget('admin.attributes.active');
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<int, string>  $values
     */
    private function syncValues(ProductAttribute $attribute, array $values): void
    {
        $attribute->values()->delete();

        $unique = collect($values)
            ->map(fn ($v) => trim((string) $v))
            ->filter(fn ($v) => $v !== '')
            ->unique(fn ($v) => mb_strtolower($v))
            ->values();

        $now = now();
        $rows = $unique->map(fn (string $val): array => [
            'product_attribute_id' => $attribute->id,
            'value' => $val,
            'created_at' => $now,
            'updated_at' => $now,
        ])->all();

        if ($rows !== []) {
            ProductAttributeValue::query()->insert($rows);
        }
    }
}
