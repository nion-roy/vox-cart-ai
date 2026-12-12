<?php

return [
    'currency' => env('APP_CURRENCY', 'BDT'),
    'currency_symbol' => env('APP_CURRENCY_SYMBOL', '৳'),
    'tax_rate' => 0.00,
    'stock_reservation_ttl_minutes' => 15,
    'default_low_stock_threshold' => 5,
    'guest_cart_cookie' => 'voxcart_guest_token',
    'guest_cart_ttl_days' => 30,
    'support_phone' => env('SUPPORT_PHONE', '+8801700000000'),
    'support_whatsapp' => env('SUPPORT_WHATSAPP', '8801700000000'),
    'support_messenger' => env('SUPPORT_MESSENGER', 'voxcart.ai'),
];
