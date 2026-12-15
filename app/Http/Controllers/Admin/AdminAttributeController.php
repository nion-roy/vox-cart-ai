<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreAttributeRequest;
use App\Http\Requests\Admin\UpdateAttributeRequest;
use App\Models\ProductAttribute;
use App\Services\Admin\AdminAttributeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AdminAttributeController extends Controller
{
    public function __construct(
        private readonly AdminAttributeService $attributeService,
    ) {}

    public function index(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Attributes', [
            'attributes' => $this->attributeService->paginate($search, $status, $perPage),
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
    public function store(StoreAttributeRequest $request): RedirectResponse
    {
        $this->attributeService->createAttribute($request->validated());

        return back()->with('success', 'Attribute created successfully.');
    }

    /**
     * @throws Throwable
     */
    public function update(UpdateAttributeRequest $request, ProductAttribute $attribute): RedirectResponse
    {
        $this->attributeService->updateAttribute($attribute, $request->validated());

        return back()->with('success', 'Attribute updated successfully.');
    }

    /**
     * @throws Throwable
     */
    public function destroy(ProductAttribute $attribute): RedirectResponse
    {
        $this->attributeService->deleteAttribute($attribute);

        return back()->with('success', 'Attribute deleted.');
    }
}
