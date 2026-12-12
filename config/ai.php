<?php

return [
    'default' => env('AI_PROVIDER', 'openai'),

    'model' => env('AI_MODEL', 'gpt-4o-mini'),
    'api_key' => env('AI_API_KEY'),
    'base_url' => env('AI_BASE_URL'),
    'timeout' => (int) env('AI_TIMEOUT', 20),
    'max_tokens' => (int) env('AI_MAX_TOKENS', 800),
    'temperature' => (float) env('AI_TEMPERATURE', 0.2),

    'rate_limit_per_minute' => (int) env('AI_RATE_LIMIT_PER_MINUTE', 30),
    'confirmation_ttl_minutes' => (int) env('AI_CONFIRMATION_TTL_MINUTES', 10),
    'max_context_messages' => 12,
    'prompt_version' => 'v1.0.0',

    'voice' => [
        'default_language' => env('VOICE_DEFAULT_LANGUAGE', 'en-US'),
        'supported_languages' => explode(',', (string) env('VOICE_SUPPORTED_LANGUAGES', 'en-US,bn-BD')),
        'tts_enabled' => (bool) env('VOICE_TTS_ENABLED', true),
    ],
];
