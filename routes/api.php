<?php

use App\Http\Controllers\Api\V1\AddressController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Api\V1\CourierWebhookController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ProductController;
use App\Http\Controllers\Api\V1\VoiceAssistantController;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', function (): JsonResponse {
        return response()->json([
            'status' => 'ok',
            'service' => config('app.name', 'VoxCart AI'),
            'timestamp' => now()->toIso8601String(),
        ]);
    });

    Route::get('/products/search', [ProductController::class, 'search'])->middleware('throttle:api');
    Route::get('/products/{product}', [ProductController::class, 'show'])->middleware('throttle:api');

    Route::middleware('throttle:api')->group(function (): void {
        Route::get('/cart', [CartController::class, 'show']);
        Route::post('/cart/items', [CartController::class, 'storeItem']);
        Route::patch('/cart/items/{item}', [CartController::class, 'updateItem']);
        Route::delete('/cart/items/{item}', [CartController::class, 'removeItem']);
        Route::post('/cart/coupon', [CartController::class, 'applyCoupon']);
        Route::delete('/cart/coupon', [CartController::class, 'removeCoupon']);
        Route::post('/checkout', [CheckoutController::class, 'store']);
        Route::post('/payments/initiate', [PaymentController::class, 'initiate']);
    });

    Route::middleware('throttle:ai')->prefix('voice')->group(function (): void {
        Route::post('/message', [VoiceAssistantController::class, 'message']);
        Route::post('/audio-message', [VoiceAssistantController::class, 'audioMessage']);
        Route::post('/transcribe', [VoiceAssistantController::class, 'transcribe']);
        Route::post('/confirm-action', [VoiceAssistantController::class, 'confirm']);
        Route::get('/history', [VoiceAssistantController::class, 'history']);
        Route::delete('/history', [VoiceAssistantController::class, 'clear']);
        Route::post('/client-error', [VoiceAssistantController::class, 'logClientError']);
    });

    Route::post('/payments/webhook/{provider}', [PaymentController::class, 'webhook']);
    Route::post('/couriers/webhook/{provider}', [CourierWebhookController::class, 'webhook']);

    Route::middleware(['auth:sanctum', 'throttle:api'])->group(function (): void {
        Route::get('/orders', [OrderController::class, 'index']);
        Route::get('/orders/{order}', [OrderController::class, 'show']);
        Route::get('/orders/{order}/tracking', [OrderController::class, 'tracking']);
        Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);

        Route::get('/addresses', [AddressController::class, 'index']);
        Route::post('/addresses', [AddressController::class, 'store']);
        Route::put('/addresses/{address}', [AddressController::class, 'update']);
        Route::delete('/addresses/{address}', [AddressController::class, 'destroy']);
    });
});
