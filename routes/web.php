<?php

use App\Http\Controllers\Admin\AdminCatalogController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminOperationsController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Web\AccountController;
use App\Http\Controllers\Web\AuthController;
use App\Http\Controllers\Web\CartPageController;
use App\Http\Controllers\Web\CatalogController;
use App\Http\Controllers\Web\HomeController;
use App\Http\Controllers\Web\OrderPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::inertia('/about', 'Storefront/About')->name('about');
Route::inertia('/contact', 'Storefront/Contact')->name('contact');
Route::inertia('/blog', 'Storefront/Blog')->name('blog');
Route::get('/products', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('catalog.show');
Route::get('/cart', [CartPageController::class, 'cart'])->name('cart.index');
Route::prefix('cart-api')->group(function (): void {
    Route::get('/', [CartController::class, 'show']);
    Route::post('/items', [CartController::class, 'storeItem']);
    Route::patch('/items/{item}', [CartController::class, 'updateItem']);
    Route::delete('/items/{item}', [CartController::class, 'removeItem']);
    Route::post('/coupon', [CartController::class, 'applyCoupon']);
    Route::delete('/coupon', [CartController::class, 'removeCoupon']);
});
Route::get('/checkout', [CartPageController::class, 'checkout'])->name('checkout.index');
Route::post('/checkout-api', [CheckoutController::class, 'store']);
Route::post('/checkout-api/lead', [CheckoutController::class, 'captureLead']);
Route::get('/checkout/success/{order:order_number}', [CartPageController::class, 'thankYou'])->name('checkout.thank-you');

Route::middleware('auth')->group(function (): void {
    Route::post('/products/{product}/reviews', [CatalogController::class, 'storeReview'])->name('catalog.reviews.store');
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
    Route::get('/orders/products/search', [AdminDashboardController::class, 'searchOrderProducts'])->name('orders.products.search');
    Route::post('/orders/bulk-update', [AdminDashboardController::class, 'bulkUpdateOrders'])->name('orders.bulk-update');
    Route::get('/orders/bulk-invoices', [AdminDashboardController::class, 'bulkInvoices'])->name('orders.bulk-invoices');
    Route::get('/orders/{order}/invoice', [AdminDashboardController::class, 'invoice'])->name('orders.invoice');
    Route::get('/orders/{order:order_number}/details', [AdminDashboardController::class, 'editOrder'])->name('orders.details');
    Route::put('/orders/{order}', [AdminDashboardController::class, 'updateOrder'])->name('orders.update');
    Route::patch('/orders/{order}/status', [AdminDashboardController::class, 'updateOrderStatus'])->name('orders.status');
    Route::patch('/orders/{order}/payment-status', [AdminDashboardController::class, 'updatePaymentStatus'])->name('orders.payment-status');
    Route::post('/orders/{order}/courier', [AdminDashboardController::class, 'assignCourier'])->name('orders.courier');
    Route::post('/orders/{order}/courier/sync', [AdminDashboardController::class, 'syncCourierStatus'])->name('orders.courier.sync');
    Route::post('/orders/fraud-check', [AdminDashboardController::class, 'checkCustomerFraud'])->name('orders.fraud-check');

    Route::get('/customers', [AdminOperationsController::class, 'customers'])->name('customers');
    Route::patch('/customers/{customer}/toggle', [AdminOperationsController::class, 'toggleCustomerStatus'])->name('customers.toggle');
    Route::get('/leads', [AdminOperationsController::class, 'leads'])->name('leads');
    Route::post('/leads/bulk-action', [AdminOperationsController::class, 'bulkLeadAction'])->name('leads.bulk-action');
    Route::post('/leads/{lead}/convert', [AdminOperationsController::class, 'convertLeadToOrder'])->name('leads.convert');
    Route::patch('/leads/{lead}/status', [AdminOperationsController::class, 'updateLeadStatus'])->name('leads.status');
    Route::get('/notifications/poll', [AdminOperationsController::class, 'pollNotifications'])->name('notifications.poll');
    Route::post('/notifications/read-all', [AdminOperationsController::class, 'markAllNotificationsRead'])->name('notifications.read-all');
    Route::post('/notifications/{notification}/read', [AdminOperationsController::class, 'markNotificationRead'])->name('notifications.read');
    Route::get('/reviews', [AdminOperationsController::class, 'reviews'])->name('reviews');
    Route::patch('/reviews/{review}/toggle', [AdminOperationsController::class, 'toggleReviewApproval'])->name('reviews.toggle');
    Route::post('/reviews/{review}/reply', [AdminOperationsController::class, 'replyReview'])->name('reviews.reply');
    Route::delete('/reviews/{review}', [AdminOperationsController::class, 'destroyReview'])->name('reviews.destroy');
    Route::get('/coupons', [AdminOperationsController::class, 'coupons'])->name('coupons');
    Route::post('/coupons', [AdminOperationsController::class, 'storeCoupon'])->name('coupons.store');
    Route::get('/payments', [AdminOperationsController::class, 'payments'])->name('payments');
    Route::get('/shipping', [AdminOperationsController::class, 'shipping'])->name('shipping');
    Route::post('/shipping', [AdminOperationsController::class, 'storeShippingMethod'])->name('shipping.store');
    Route::get('/ai', [AdminDashboardController::class, 'aiLogs'])->name('ai');
    Route::get('/audit-logs', [AdminOperationsController::class, 'auditLogs'])->name('audit-logs');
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
