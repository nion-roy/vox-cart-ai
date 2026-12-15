<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBrandRequest;
use App\Http\Requests\Admin\UpdateBrandRequest;
use App\Models\Brand;
use App\Services\Admin\AdminBrandService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AdminBrandController extends Controller
{
    public function __construct(
        private readonly AdminBrandService $brandService,
    ) {}

    public function index(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Brands', [
            'brands' => $this->brandService->paginate($search, $status, $perPage),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * @throws Throwable
     */
    public function store(StoreBrandRequest $request): RedirectResponse
    {
        $this->brandService->createBrand($request->validated());

        return back()->with('success', 'Brand created successfully.');
    }

    /**
     * @throws Throwable
     */
    public function update(UpdateBrandRequest $request, Brand $brand): RedirectResponse
    {
        $this->brandService->updateBrand($brand, $request->validated());

        return back()->with('success', 'Brand updated successfully.');
    }

    /**
     * @throws Throwable
     */
    public function destroy(Brand $brand): RedirectResponse
    {
        $this->brandService->deleteBrand($brand);

        return back()->with('success', 'Brand deleted.');
    }
}
