<?php

namespace App\Services\AI;

use App\Models\AiConversation;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Throwable;

class AiMemoryService
{
    private const MAX_FILE_BYTES = 524288; // 512 KB

    public function memoryPath(): string
    {
        return storage_path('app/ai/memory.md');
    }

    /**
     * Append every executed AI action into storage/app/ai/memory.md for fast context & auditability.
     *
     * @param  array<string, mixed>  $validatedIntent
     * @param  array<string, mixed>  $execution
     */
    public function recordAction(
        AiConversation $conversation,
        string $userMessage,
        array $validatedIntent,
        array $execution,
    ): void {
        try {
            $path = $this->memoryPath();
            File::ensureDirectoryExists(dirname($path));

            if (! File::exists($path)) {
                File::put(
                    $path,
                    "# VoxCart AI Action Memory\n\n> Automated structured memory of AI shopping, cart, and order processing actions.\n\n"
                );
            } elseif (File::size($path) > self::MAX_FILE_BYTES) {
                $existing = File::get($path);
                $trimmed = "# VoxCart AI Action Memory (Rotated)\n\n".mb_substr($existing, -262144);
                File::put($path, $trimmed);
            }

            $timestamp = now()->toDateTimeString();
            $intent = (string) ($validatedIntent['intent'] ?? 'unknown');
            $status = (string) ($execution['status'] ?? 'unknown');
            $lang = (string) ($validatedIntent['language'] ?? $conversation->language ?? 'en-US');
            $cleanPrompt = str_replace(["\r", "\n"], ' ', Str::limit(trim($userMessage), 160));
            $cleanReply = str_replace(["\r", "\n"], ' ', Str::limit(trim((string) ($execution['reply'] ?? '')), 200));

            $metaParts = [];
            if (! empty($execution['data']['order_number'])) {
                $metaParts[] = 'Order: '.$execution['data']['order_number'];
            }
            if (! empty($execution['data']['status'])) {
                $metaParts[] = 'OrderStatus: '.$execution['data']['status'];
            }
            if (! empty($execution['data']['products']) && is_array($execution['data']['products'])) {
                $names = collect($execution['data']['products'])->pluck('name')->take(3)->implode(', ');
                if ($names !== '') {
                    $metaParts[] = 'Products: '.$names;
                }
            }
            if (! empty($execution['data']['cart']['items_count'])) {
                $metaParts[] = 'CartItems: '.$execution['data']['cart']['items_count'];
            }

            $metaLine = $metaParts !== [] ? ' | '.implode(' | ', $metaParts) : '';

            $entry = sprintf(
                "- **[%s]** `conv:%d` `%s` (`%s`, `%s`)%s\n  - User: %s\n  - Assistant: %s\n",
                $timestamp,
                $conversation->id,
                $intent,
                $status,
                $lang,
                $metaLine,
                $cleanPrompt,
                $cleanReply,
            );

            File::append($path, $entry);
        } catch (Throwable) {
            // Never fail a customer shopping flow if memory file write hits a filesystem issue.
        }
    }

    /**
     * Read recent memory lines for the current conversation to give the AI fast recall
     * from product discovery through order placement and processing.
     *
     * @return list<string>
     */
    public function getRecentMemoryForConversation(AiConversation $conversation, int $limit = 6): array
    {
        try {
            $path = $this->memoryPath();
            if (! File::exists($path)) {
                return [];
            }

            $content = File::get($path);
            $marker = "`conv:{$conversation->id}`";
            $lines = preg_split('/\r\n|\r|\n/', $content) ?: [];
            $matched = [];

            foreach ($lines as $i => $line) {
                if (str_contains($line, $marker)) {
                    $userLine = $lines[$i + 1] ?? '';
                    $assistantLine = $lines[$i + 2] ?? '';
                    $matched[] = trim($line.' '.$userLine.' '.$assistantLine);
                }
            }

            return array_slice($matched, -$limit);
        } catch (Throwable) {
            return [];
        }
    }
}
