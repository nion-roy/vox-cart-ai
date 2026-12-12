<?php

return [
    'default' => env('PAYMENT_DEFAULT_GATEWAY', 'cod'),

    'gateways' => [
        'cod' => [
            'enabled' => true,
            'label' => 'Cash on Delivery',
        ],
        'sslcommerz' => [
            'enabled' => (bool) env('SSLCOMMERZ_STORE_ID'),
            'store_id' => env('SSLCOMMERZ_STORE_ID'),
            'store_password' => env('SSLCOMMERZ_STORE_PASSWORD'),
            'sandbox' => (bool) env('SSLCOMMERZ_SANDBOX', true),
        ],
        'bkash' => [
            'enabled' => (bool) env('BKASH_APP_KEY'),
            'app_key' => env('BKASH_APP_KEY'),
            'app_secret' => env('BKASH_APP_SECRET'),
            'username' => env('BKASH_USERNAME'),
            'password' => env('BKASH_PASSWORD'),
            'sandbox' => (bool) env('BKASH_SANDBOX', true),
        ],
    ],
];
