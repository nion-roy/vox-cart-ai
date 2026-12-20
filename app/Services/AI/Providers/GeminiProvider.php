<?php

namespace App\Services\AI\Providers;

use App\Models\AiProviderLog;
use Illuminate\Support\Facades\Http;
use Throwable;

class GeminiProvider extends OpenAiCompatibleProvider
{
    public function extractIntent(
        string $message,
        string $language,
        array $recentMessages = [],
        array $contextSummary = [],
    ): array {
        $apiKey = (string) config('ai.api_key');
        $model = (string) config('ai.model', 'gemini-2.5-flash');
        $promptVersion = (string) config('ai.prompt_version', 'v1.0.0');

        if (! $apiKey) {
            AiProviderLog::query()->create([
                'provider' => 'gemini',
                'model' => 'rule-fallback',
                'prompt_version' => $promptVersion,
                'latency_ms' => 1,
                'tokens_used' => 0,
                'status' => 'fallback',
                'error_message' => 'AI_API_KEY not configured; using deterministic bilingual parser.',
            ]);

            return $this->deterministicFallback($message, $language);
        }

        $detectedLanguage = $this->detectLanguageFromMessage($message, 'en-US');
        $start = microtime(true);
        $systemPrompt = $this->buildSystemPrompt($detectedLanguage, $contextSummary);

        $contents = [];
        foreach (array_slice($recentMessages, -6) as $msg) {
            $contents[] = [
                'role' => $msg['role'] === 'assistant' ? 'model' : 'user',
                'parts' => [['text' => (string) $msg['content']]],
            ];
        }
        $contents[] = [
            'role' => 'user',
            'parts' => [['text' => $message]],
        ];

        $endpoint = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";

        try {
            $payload = [
                'systemInstruction' => [
                    'parts' => [['text' => $systemPrompt]],
                ],
                'contents' => $contents,
                'generationConfig' => [
                    'temperature' => (float) config('ai.temperature', 0.2),
                    'maxOutputTokens' => (int) config('ai.max_tokens', 800),
                    'responseMimeType' => 'application/json',
                ],
            ];

            $modelsToTry = array_values(array_unique([$model, 'gemini-2.5-flash-lite', 'gemini-2.0-flash']));
            $response = null;
            $usedModel = $model;

            foreach ($modelsToTry as $candidateModel) {
                $usedModel = $candidateModel;
                $candidateEndpoint = "https://generativelanguage.googleapis.com/v1beta/models/{$candidateModel}:generateContent";

                $response = Http::withHeaders([
                    'x-goog-api-key' => $apiKey,
                    'Content-Type' => 'application/json',
                ])
                    ->timeout((int) config('ai.timeout', 20))
                    ->post($candidateEndpoint, $payload);

                if ($response->successful()) {
                    break;
                }
            }

            $model = $usedModel;

            $latencyMs = (int) round((microtime(true) - $start) * 1000);
            $data = $response->json() ?? [];
            $content = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;

            if (is_string($content)) {
                $cleaned = trim((string) preg_replace('/^```(?:json)?\s*|\s*```$/m', '', trim($content)));
                $decoded = json_decode($cleaned, true);
            } else {
                $decoded = null;
            }

            if (! $response->successful() || ! is_array($decoded)) {
                $apiError = $data['error']['message'] ?? ('HTTP '.$response->status());
                AiProviderLog::query()->create([
                    'provider' => 'gemini',
                    'model' => $model,
                    'prompt_version' => $promptVersion,
                    'latency_ms' => $latencyMs,
                    'tokens_used' => (int) ($data['usageMetadata']['totalTokenCount'] ?? 0),
                    'status' => 'error',
                    'error_message' => substr((string) $apiError, 0, 240),
                ]);

                return $this->deterministicFallback($message, $language);
            }

            AiProviderLog::query()->create([
                'provider' => 'gemini',
                'model' => $model,
                'prompt_version' => $promptVersion,
                'latency_ms' => $latencyMs,
                'tokens_used' => (int) ($data['usageMetadata']['totalTokenCount'] ?? 0),
                'status' => 'success',
            ]);

            $extractedFields = $this->extractCheckoutFieldsFromText($message);
            if (! empty($extractedFields)) {
                $geminiParams = is_array($decoded['parameters'] ?? null) ? $decoded['parameters'] : [];
                $decoded['parameters'] = array_merge($geminiParams, $extractedFields);
                if (in_array($decoded['intent'] ?? '', ['clarify_request', 'ask_general_question', 'search_products'], true)) {
                    $decoded['intent'] = 'provide_checkout_info';
                }
            }

            if (in_array($decoded['intent'] ?? '', ['search_products', 'recommend_products'], true)) {
                $geminiParams = is_array($decoded['parameters'] ?? null) ? $decoded['parameters'] : [];
                if (empty($geminiParams['max_price'])) {
                    $detectedMaxPrice = $this->extractMaxPriceFromText($message);
                    if ($detectedMaxPrice !== null) {
                        $geminiParams['max_price'] = $detectedMaxPrice;
                    }
                }
                if (empty($geminiParams['category'])) {
                    $detectedCategory = $this->detectCategorySlugFromText($message);
                    if ($detectedCategory !== null) {
                        $geminiParams['category'] = $detectedCategory;
                    }
                }
                $decoded['parameters'] = $geminiParams;
            }

            if ($detectedLanguage !== 'auto') {
                $decoded['language'] = $detectedLanguage;
            } elseif (empty($decoded['language']) || $decoded['language'] === 'auto') {
                $decoded['language'] = 'en-US';
            }

            return $decoded;
        } catch (Throwable $e) {
            AiProviderLog::query()->create([
                'provider' => 'gemini',
                'model' => $model,
                'prompt_version' => $promptVersion,
                'latency_ms' => (int) round((microtime(true) - $start) * 1000),
                'tokens_used' => 0,
                'status' => 'error',
                'error_message' => substr($e->getMessage(), 0, 240),
            ]);

            return $this->deterministicFallback($message, $language);
        }
    }

    public function transcribeAudio(string $audioBytes, string $mimeType, string $languageHint = 'bn-BD'): string
    {
        $apiKey = (string) config('ai.api_key');
        if (! $apiKey || $audioBytes === '') {
            return '';
        }

        $model = (string) config('ai.model', 'gemini-2.5-flash');
        $modelsToTry = array_values(array_unique([$model, 'gemini-2.5-flash-lite', 'gemini-2.0-flash']));
        $cleanMime = explode(';', $mimeType)[0] ?: 'audio/webm';

        $preferredHint = str_starts_with($languageHint, 'bn')
            ? 'Bangla (বাংলা) or English'
            : 'English or Bangla (বাংলা)';

        $payload = [
            'contents' => [
                [
                    'role' => 'user',
                    'parts' => [
                        [
                            'text' => "This audio is from a Bangladeshi e-commerce voice assistant whose primary languages are {$preferredHint}. Transcribe the exact spoken words into text. Write Bangla speech in Bangla script (বাংলা) and English speech in English (Latin script). IMPORTANT: Do NOT transcribe Bangla or South Asian accented speech as Hindi/Devanagari (देवनागरी) unless the speaker is unmistakably speaking pure Hindi. Do NOT translate. If the audio is silent or unintelligible, return an empty string. Return ONLY the transcribed text, nothing else.",
                        ],
                        [
                            'inlineData' => [
                                'mimeType' => $cleanMime,
                                'data' => base64_encode($audioBytes),
                            ],
                        ],
                    ],
                ],
            ],
            'generationConfig' => [
                'temperature' => 0.0,
                'maxOutputTokens' => 256,
            ],
        ];

        foreach ($modelsToTry as $candidateModel) {
            try {
                $response = Http::withHeaders([
                    'x-goog-api-key' => $apiKey,
                    'Content-Type' => 'application/json',
                ])
                    ->timeout((int) config('ai.timeout', 20))
                    ->post("https://generativelanguage.googleapis.com/v1beta/models/{$candidateModel}:generateContent", $payload);

                if ($response->successful()) {
                    $text = $response->json('candidates.0.content.parts.0.text');

                    return is_string($text) ? trim($text) : '';
                }
            } catch (Throwable) {
                continue;
            }
        }

        return '';
    }
}
