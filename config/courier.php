<?php

return [
    'steadfast' => [
        'base_url' => env('STEADFAST_BASE_URL', 'https://portal.packzy.com/api/v1'),
        'api_key' => env('STEADFAST_API_KEY'),
        'secret_key' => env('STEADFAST_SECRET_KEY'),
        'webhook_secret' => env('STEADFAST_WEBHOOK_SECRET'),
    ],

    'pathao' => [
        'base_url' => env('PATHAO_BASE_URL', 'https://api-hermes.pathao.com'),
        'client_id' => env('PATHAO_CLIENT_ID'),
        'client_secret' => env('PATHAO_CLIENT_SECRET'),
        'username' => env('PATHAO_USERNAME'),
        'password' => env('PATHAO_PASSWORD'),
        'store_id' => env('PATHAO_STORE_ID'),
        'webhook_secret' => env('PATHAO_WEBHOOK_SECRET'),
    ],

    'redx' => [
        'base_url' => env('REDX_BASE_URL', 'https://openapi.redx.com.bd/v1.0.0-beta'),
        'api_token' => env('REDX_API_TOKEN'),
        'webhook_secret' => env('REDX_WEBHOOK_SECRET'),
    ],

    'fraud_check' => [
        'enabled' => (bool) env('FRAUD_CHECK_ENABLED', true),
        'provider' => env('FRAUD_CHECK_PROVIDER', 'bdcourier'),
        'base_url' => env('FRAUD_CHECK_BASE_URL', 'https://bdcourier.com/api/courier-check'),
        'api_key' => env('FRAUD_CHECK_API_KEY'),
        'timeout' => (int) env('FRAUD_CHECK_TIMEOUT', 8),
        'cache_ttl_seconds' => (int) env('FRAUD_CHECK_CACHE_TTL', 21600),
    ],
];
