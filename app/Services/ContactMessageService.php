<?php

namespace App\Services;

use App\Mail\ContactMessageReplyMail;
use App\Models\AdminNotification;
use App\Models\ContactMessage;
use App\Repositories\Contracts\ContactMessageRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ContactMessageService
{
    public function __construct(
        private readonly ContactMessageRepositoryInterface $messages,
    ) {}

    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator
    {
        return $this->messages->paginateAdmin($search, $status, $perPage);
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function submit(array $data, ?int $userId = null): ContactMessage
    {
        DB::beginTransaction();

        try {
            $message = $this->messages->create([
                'user_id' => $userId,
                'name' => trim((string) $data['name']),
                'email' => trim((string) $data['email']),
                'phone' => ! empty($data['phone']) ? trim((string) $data['phone']) : null,
                'subject' => trim((string) $data['subject']),
                'message' => trim((string) $data['message']),
                'status' => 'new',
            ]);

            AdminNotification::query()->create([
                'type' => 'contact_message',
                'title' => 'New Contact Message',
                'message' => "{$message->name}: {$message->subject}",
                'payload' => [
                    'contact_message_id' => $message->id,
                    'email' => $message->email,
                ],
                'link' => '/admin/website/contact-messages',
                'is_read' => false,
            ]);

            DB::commit();

            return $message;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function markAsRead(ContactMessage $message): ContactMessage
    {
        $updated = $message->status === 'new'
            ? $this->messages->update($message, ['status' => 'read'])
            : $message;

        $this->markNotificationRead($message->id);

        return $updated;
    }

    /**
     * @throws Throwable
     */
    public function reply(ContactMessage $message, string $replyText, int $adminUserId): ContactMessage
    {
        DB::beginTransaction();

        try {
            $updated = $this->messages->update($message, [
                'admin_reply' => trim($replyText),
                'replied_by' => $adminUserId,
                'replied_at' => now(),
                'status' => 'replied',
            ]);

            $this->markNotificationRead($message->id);

            Mail::to($updated->email)->send(new ContactMessageReplyMail($updated));

            DB::commit();

            return $updated;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    private function markNotificationRead(int $contactMessageId): void
    {
        AdminNotification::query()
            ->unread()
            ->where('type', 'contact_message')
            ->where('payload->contact_message_id', $contactMessageId)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
    }

    /**
     * @throws Throwable
     */
    public function delete(ContactMessage $message): void
    {
        DB::beginTransaction();

        try {
            $this->markNotificationRead($message->id);
            $this->messages->delete($message);
            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
