<?php

use App\Http\Controllers\Admin\AdminCatalogController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminOperationsController;
use App\Http\Controllers\Web\AccountController;
use App\Http\Controllers\Web\AuthController;
use App\Http\Controllers\Web\CartPageController;
use App\Http\Controllers\Web\CatalogController;
use App\Http\Controllers\Web\HomeController;
use App\Http\Controllers\Web\OrderPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/products', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('catalog.show');
Route::get('/cart', [CartPageController::class, 'cart'])->name('cart.index');
Route::get('/checkout', [CartPageController::class, 'checkout'])->name('checkout.index');
Route::get('/checkout/success/{order:order_number}', [CartPageController::class, 'thankYou'])->name('checkout.thank-you');

Route::middleware('auth')->group(function (): void {
    Route::get('/orders', [OrderPageController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order}', [OrderPageController::class, 'show'])->name('orders.show');
    Route::get('/account/addresses', [AccountController::class, 'addresses'])->name('account.addresses');
    Route::get('/account/profile', [AccountController::class, 'profile'])->name('account.profile');
    Route::patch('/account/profile', [AccountController::class, 'updateProfile'])->name('account.profile.update');
});

Route::middleware(['auth', 'role:super-admin,admin,manager'])->prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::get('/products', [AdminDashboardController::class, 'products'])->name('products');
    Route::post('/products', [AdminCatalogController::class, 'storeProduct'])->name('products.store');
    Route::get('/categories', [AdminCatalogController::class, 'categories'])->name('categories');
    Route::post('/categories', [AdminCatalogController::class, 'storeCategory'])->name('categories.store');
    Route::get('/brands', [AdminCatalogController::class, 'brands'])->name('brands');
    Route::post('/brands', [AdminCatalogController::class, 'storeBrand'])->name('brands.store');
    Route::get('/inventory', [AdminCatalogController::class, 'inventory'])->name('inventory');
    Route::post('/inventory/{inventory}/adjust', [AdminCatalogController::class, 'adjustInventory'])->name('inventory.adjust');

    Route::get('/orders', [AdminDashboardController::class, 'orders'])->name('orders');
    Route::get('/orders/{order}/invoice', [AdminDashboardController::class, 'invoice'])->name('orders.invoice');
    Route::patch('/orders/{order}/status', [AdminDashboardController::class, 'updateOrderStatus'])->name('orders.status');

    Route::get('/customers', [AdminOperationsController::class, 'customers'])->name('customers');
    Route::patch('/customers/{customer}/toggle', [AdminOperationsController::class, 'toggleCustomerStatus'])->name('customers.toggle');
    Route::get('/coupons', [AdminOperationsController::class, 'coupons'])->name('coupons');
    Route::post('/coupons', [AdminOperationsController::class, 'storeCoupon'])->name('coupons.store');
    Route::get('/payments', [AdminOperationsController::class, 'payments'])->name('payments');
    Route::get('/shipping', [AdminOperationsController::class, 'shipping'])->name('shipping');
    Route::post('/shipping', [AdminOperationsController::class, 'storeShippingMethod'])->name('shipping.store');
    Route::get('/ai', [AdminDashboardController::class, 'aiLogs'])->name('ai');
    Route::get('/settings', [AdminOperationsController::class, 'settings'])->name('settings');
    Route::post('/settings', [AdminOperationsController::class, 'updateSettings'])->name('settings.update');
});

Route::middleware('guest')->group(function (): void {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('/forgot-password/send-otp', [AuthController::class, 'sendOtp'])->middleware('throttle:6,1')->name('password.otp.send');
    Route::post('/forgot-password/reset-otp', [AuthController::class, 'resetWithOtp'])->middleware('throttle:10,1')->name('password.otp.reset');
});

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');
