<?php

namespace App\Services\AI;

use App\Models\AiActionConfirmation;
use App\Models\AiConversation;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ConfirmationService
{
    /**
     * Create a time-bound, payload-hashed confirmation record.
     *
     * @param  array<string, mixed>  $payload
     */
    public function create(
        AiConversation $conversation,
        ?User $user,
        ?string $guestToken,
        string $intent,
        array $payload,
    ): AiActionConfirmation {
        $ttl = (int) config('ai.confirmation_ttl_minutes', 10);

        return AiActionConfirmation::query()->create([
            'ai_conversation_id' => $conversation->id,
            'user_id' => $user?->id,
            'guest_token' => $user ? null : $guestToken,
            'token' => Str::random(48),
            'intent' => $intent,
            'payload' => $payload,
            'payload_hash' => $this->hashPayload($payload),
            'expires_at' => now()->addMinutes($ttl),
        ]);
    }

    /**
     * Verify ownership, expiration, and payload integrity before executing a confirmed action.
     *
     * @throws ValidationException
     */
    public function verifyAndConsume(string $token, ?User $user, ?string $guestToken): AiActionConfirmation
    {
        $record = AiActionConfirmation::query()->where('token', $token)->first();

        if (! $record) {
            throw ValidationException::withMessages(['token' => 'Invalid confirmation token.']);
        }

        if ($record->confirmed_at !== null) {
            throw ValidationException::withMessages(['token' => 'This action has already been confirmed.']);
        }

        if ($record->expires_at->isPast()) {
            throw ValidationException::withMessages(['token' => 'This confirmation has expired. Please ask again.']);
        }

        if ($user && $record->user_id !== $user->id) {
            abort(403, 'Confirmation does not belong to the authenticated user.');
        }

        if (! $user && $record->guest_token !== $guestToken) {
            abort(403, 'Confirmation does not belong to this session.');
        }

        $expectedHash = $this->hashPayload($record->payload);
        if (! hash_equals($record->payload_hash, $expectedHash)) {
            throw ValidationException::withMessages(['token' => 'Confirmation payload integrity check failed.']);
        }

        $record->update(['confirmed_at' => now()]);

        return $record;
    }

    /**
     * Produce a deterministic SHA-256 hash regardless of MySQL JSON key reordering.
     *
     * @param  array<string, mixed>  $payload
     */
    private function hashPayload(array $payload): string
    {
        $sorted = $this->sortRecursive($payload);

        return hash('sha256', json_encode($sorted, JSON_THROW_ON_ERROR));
    }

    private function sortRecursive(array $data): array
    {
        foreach ($data as $key => $value) {
            if (is_array($value)) {
                $data[$key] = $this->sortRecursive($value);
            }
        }

        if (! array_is_list($data)) {
            ksort($data);
        }

        return $data;
    }
}
