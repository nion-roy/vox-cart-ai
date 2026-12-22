<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Web\StoreContactMessageRequest;
use App\Services\BlogPostService;
use App\Services\ContactMessageService;
use App\Services\LandingPageService;
use App\Services\WebsitePageService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class WebsitePageController extends Controller
{
    public function __construct(
        private readonly WebsitePageService $pageService,
        private readonly BlogPostService $blogService,
        private readonly ContactMessageService $contactService,
        private readonly LandingPageService $landingPageService,
    ) {}

    public function about(): Response
    {
        return Inertia::render('Storefront/About', [
            'page' => $this->pageService->getPage('about'),
        ]);
    }

    public function contact(): Response
    {
        return Inertia::render('Storefront/Contact', [
            'page' => $this->pageService->getPage('contact'),
        ]);
    }

    public function submitContact(StoreContactMessageRequest $request): RedirectResponse
    {
        $this->contactService->submit($request->validated(), $request->user()?->id);

        return back()->with('success', 'Thank you for contacting us! Our support team will reply shortly.');
    }

    public function blog(): Response
    {
        return Inertia::render('Storefront/Blog', [
            'page' => $this->pageService->getPage('blog'),
            'posts' => $this->blogService->listPublished(),
        ]);
    }

    public function blogShow(string $slug): Response
    {
        $post = $this->blogService->findPublishedBySlug($slug);
        abort_if($post === null, 404);

        $this->blogService->recordView($post);

        return Inertia::render('Storefront/BlogShow', [
            'post' => $post->fresh(),
        ]);
    }

    public function policy(string $slug): Response
    {
        abort_unless(in_array($slug, ['returns', 'shipping', 'terms', 'privacy'], true), 404);

        return Inertia::render('Storefront/PolicyPage', [
            'page' => $this->pageService->getPage($slug),
        ]);
    }

    public function landingPage(string $slug): Response
    {
        $page = $this->landingPageService->findPublishedBySlug($slug);
        abort_if($page === null, 404);

        return Inertia::render('Storefront/LandingPage', [
            'landingPage' => $page,
        ]);
    }
}
