<?php

namespace App\Services\AI\Contracts;

interface AiProviderInterface
{
    /**
     * Extract a structured shopping intent from a customer message and minimal conversation context.
     *
     * @param  array<int, array{role: string, content: string}>  $recentMessages
     * @param  array<string, mixed>  $contextSummary
     * @return array<string, mixed>
     */
    public function extractIntent(
        string $message,
        string $language,
        array $recentMessages = [],
        array $contextSummary = [],
    ): array;
}
