<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBlogPostRequest;
use App\Http\Requests\Admin\UpdateBlogPostRequest;
use App\Models\BlogPost;
use App\Services\AuditService;
use App\Services\BlogPostService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AdminBlogController extends Controller
{
    public function __construct(
        private readonly BlogPostService $blogService,
        private readonly AuditService $audit,
    ) {}

    public function index(Request $request): Response
    {
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50], true)
            ? (int) $request->input('per_page')
            : 10;

        return Inertia::render('Admin/Website/Blog', [
            'posts' => $this->blogService->paginateAdmin($search, $status, $perPage),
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
    public function store(StoreBlogPostRequest $request): RedirectResponse
    {
        $post = $this->blogService->create($request->validated(), $request->file('image_file'));

        $this->audit->log(
            'blog_post.created',
            $request->user(),
            $post,
            null,
            ['title' => $post->title, 'slug' => $post->slug],
            $request,
        );

        return back()->with('success', 'Blog post created.');
    }

    /**
     * @throws Throwable
     */
    public function update(UpdateBlogPostRequest $request, BlogPost $blogPost): RedirectResponse
    {
        $updated = $this->blogService->update($blogPost, $request->validated(), $request->file('image_file'));

        $this->audit->log(
            'blog_post.updated',
            $request->user(),
            $updated,
            null,
            ['title' => $updated->title, 'slug' => $updated->slug],
            $request,
        );

        return back()->with('success', 'Blog post updated.');
    }

    /**
     * @throws Throwable
     */
    public function destroy(Request $request, BlogPost $blogPost): RedirectResponse
    {
        $title = $blogPost->title;
        $this->blogService->delete($blogPost);

        $this->audit->log(
            'blog_post.deleted',
            $request->user(),
            null,
            ['title' => $title],
            null,
            $request,
        );

        return back()->with('success', 'Blog post deleted.');
    }
}
