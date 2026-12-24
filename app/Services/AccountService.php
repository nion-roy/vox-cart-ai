<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class AccountService
{
    /**
     * Update authenticated user's profile details.
     *
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateProfile(User $user, array $data): User
    {
        DB::beginTransaction();
        $newAvatarPath = null;
        $oldAvatarToDelete = null;

        try {
            $newEmail = ! empty($data['email']) ? strtolower(trim((string) $data['email'])) : null;
            $currentEmail = $user->email !== null ? strtolower((string) $user->email) : null;
            $attributes = [
                'name' => trim((string) $data['name']),
                'email' => $newEmail,
                'phone' => trim((string) $data['phone']),
                'preferred_language' => ! empty($data['preferred_language'])
                    ? (string) $data['preferred_language']
                    : ($user->preferred_language ?: 'en'),
            ];

            if ($newEmail !== $currentEmail) {
                $attributes['email_verified_at'] = null;
            }

            if (! empty($data['password'])) {
                $attributes['password'] = (string) $data['password'];
            }

            if (! empty($data['remove_avatar'])) {
                if (! empty($user->avatar) && ! $this->isExternalUrl($user->avatar)) {
                    $oldAvatarToDelete = $user->avatar;
                }
                $attributes['avatar'] = null;
            } elseif (isset($data['avatar']) && $data['avatar'] instanceof UploadedFile) {
                $newAvatarPath = $this->storeAvatar($data['avatar'], $user->avatar);
                if (! empty($user->avatar) && ! $this->isExternalUrl($user->avatar) && $user->avatar !== $newAvatarPath) {
                    $oldAvatarToDelete = $user->avatar;
                }
                $attributes['avatar'] = $newAvatarPath;
            }

            $user->update($attributes);

            DB::commit();

            if ($oldAvatarToDelete !== null) {
                Storage::disk('public')->delete($oldAvatarToDelete);
            }

            return $user->refresh();
        } catch (Throwable $e) {
            DB::rollBack();

            if ($newAvatarPath !== null) {
                Storage::disk('public')->delete($newAvatarPath);
            }

            throw $e;
        }
    }

    private function storeAvatar(UploadedFile $file, ?string $currentAvatar): string
    {
        $baseName = Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME));
        if ($baseName === '') {
            $baseName = 'avatar-'.time();
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'png');
        $fileName = "{$baseName}.{$extension}";
        $targetPath = "avatars/{$fileName}";

        if ($targetPath !== $currentAvatar && Storage::disk('public')->exists($targetPath)) {
            $fileName = "{$baseName}-".Str::lower(Str::random(4)).".{$extension}";
        }

        return (string) $file->storeAs('avatars', $fileName, 'public');
    }

    private function isExternalUrl(string $path): bool
    {
        return str_starts_with($path, 'http://') || str_starts_with($path, 'https://');
    }
}
