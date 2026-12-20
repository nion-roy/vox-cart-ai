<?php

namespace App\Repositories\Eloquent;

use App\Models\ContactMessage;
use App\Repositories\Contracts\ContactMessageRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ContactMessageRepository implements ContactMessageRepositoryInterface
{
    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return ContactMessage::query()
            ->select([
                'id',
                'user_id',
                'name',
                'email',
                'phone',
                'subject',
                'message',
                'status',
                'admin_reply',
                'replied_by',
                'replied_at',
                'created_at',
            ])
            ->with(['repliedByUser:id,name'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('subject', 'like', "%{$search}%");
                });
            })
            ->when(in_array($status, ['new', 'read', 'replied'], true), fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function create(array $data): ContactMessage
    {
        return ContactMessage::query()->create($data);
    }

    public function update(ContactMessage $message, array $data): ContactMessage
    {
        $message->update($data);

        return $message->refresh();
    }

    public function delete(ContactMessage $message): void
    {
        $message->delete();
    }
}
