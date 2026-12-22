<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreLandingPageRequest;
use App\Http\Requests\Admin\UpdateLandingPageRequest;
use App\Models\LandingPage;
use App\Services\LandingPageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminLandingPageController extends Controller
{
    public function __construct(
        private readonly LandingPageService $landingPages,
    ) {}

    public function index(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Website/LandingBuilder', [
            'pages' => $this->landingPages->paginateAdmin($search, $status, $perPage),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Website/LandingBuilderForm', [
            'landingPage' => null,
        ]);
    }

    public function store(StoreLandingPageRequest $request): RedirectResponse
    {
        $this->landingPages->create($request->validated());

        return redirect()
            ->route('admin.website.landing-builder')
            ->with('success', 'Landing page created successfully.');
    }

    public function edit(LandingPage $landingPage): Response
    {
        return Inertia::render('Admin/Website/LandingBuilderForm', [
            'landingPage' => $landingPage,
        ]);
    }

    public function update(UpdateLandingPageRequest $request, LandingPage $landingPage): RedirectResponse
    {
        $this->landingPages->update($landingPage, $request->validated());

        return redirect()
            ->route('admin.website.landing-builder')
            ->with('success', 'Landing page updated successfully.');
    }

    public function destroy(LandingPage $landingPage): RedirectResponse
    {
        $this->landingPages->delete($landingPage);

        return back()->with('success', 'Landing page deleted.');
    }
}
