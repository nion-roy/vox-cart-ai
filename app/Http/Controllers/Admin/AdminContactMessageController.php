<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReplyContactMessageRequest;
use App\Models\ContactMessage;
use App\Services\ContactMessageService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminContactMessageController extends Controller
{
    public function __construct(
        private readonly ContactMessageService $contactService,
    ) {}

    public function index(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Website/ContactMessages', [
            'messages' => $this->contactService->paginateAdmin($search, $status, $perPage),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function markRead(ContactMessage $contactMessage): RedirectResponse
    {
        $this->contactService->markAsRead($contactMessage);

        return back();
    }

    public function reply(ReplyContactMessageRequest $request, ContactMessage $contactMessage): RedirectResponse
    {
        $this->contactService->reply(
            $contactMessage,
            $request->validated('admin_reply'),
            (int) $request->user()->id
        );

        return back()->with('success', 'Reply sent to '.$contactMessage->email.' successfully.');
    }

    public function destroy(ContactMessage $contactMessage): RedirectResponse
    {
        $this->contactService->delete($contactMessage);

        return back()->with('success', 'Contact message deleted.');
    }
}
