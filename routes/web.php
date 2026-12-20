<?php

use App\Http\Controllers\Admin\AdminAttributeController;
use App\Http\Controllers\Admin\AdminBlogController;
use App\Http\Controllers\Admin\AdminBrandController;
use App\Http\Controllers\Admin\AdminCatalogController;
use App\Http\Controllers\Admin\AdminCategoryController;
use App\Http\Controllers\Admin\AdminContactMessageController;
use App\Http\Controllers\Admin\AdminDashboardController;
use App\Http\Controllers\Admin\AdminOperationsController;
use App\Http\Controllers\Admin\AdminProductController;
use App\Http\Controllers\Api\V1\CartController;
use App\Http\Controllers\Api\V1\CheckoutController;
use App\Http\Controllers\Web\AccountController;
use App\Http\Controllers\Web\AuthController;
use App\Http\Controllers\Web\CartPageController;
use App\Http\Controllers\Web\CatalogController;
use App\Http\Controllers\Web\HomeController;
use App\Http\Controllers\Web\OrderPageController;
use App\Http\Controllers\Web\WebsitePageController;
use Illuminate\Support\Facades\Route;

Route::get('/', [HomeController::class, 'index'])->name('home');
Route::get('/about', [WebsitePageController::class, 'about'])->name('about');
Route::get('/contact', [WebsitePageController::class, 'contact'])->name('contact');
Route::post('/contact', [WebsitePageController::class, 'submitContact'])->name('contact.submit');
Route::get('/blog', [WebsitePageController::class, 'blog'])->name('blog');
Route::get('/blog/{slug}', [WebsitePageController::class, 'blogShow'])->name('blog.show');
Route::get('/returns-refunds', fn () => app(WebsitePageController::class)->policy('returns'))->name('returns-refunds');
Route::get('/shipping-policy', fn () => app(WebsitePageController::class)->policy('shipping'))->name('shipping-policy');
Route::get('/terms', fn () => app(WebsitePageController::class)->policy('terms'))->name('terms');
Route::get('/privacy', fn () => app(WebsitePageController::class)->policy('privacy'))->name('privacy');
Route::get('/products', [CatalogController::class, 'index'])->name('catalog.index');
Route::get('/products/{slug}', [CatalogController::class, 'show'])->name('catalog.show');
Route::post('/products/{product:slug}/view', [CatalogController::class, 'recordView'])->name('catalog.view');
Route::get('/cart', [CartPageController::class, 'cart'])->name('cart.index');
Route::prefix('cart-api')->group(function (): void {
    Route::get('/', [CartController::class, 'show']);
    Route::post('/items', [CartController::class, 'storeItem']);
    Route::patch('/items/{item}', [CartController::class, 'updateItem']);
    Route::delete('/items/{item}', [CartController::class, 'removeItem']);
    Route::post('/coupon', [CartController::class, 'applyCoupon']);
    Route::delete('/coupon', [CartController::class, 'removeCoupon']);
    Route::patch('/shipping', [CartController::class, 'updateShipping']);
});
Route::get('/checkout', [CartPageController::class, 'checkout'])->name('checkout.index');
Route::post('/checkout-api', [CheckoutController::class, 'store']);
Route::post('/checkout-api/lead', [CheckoutController::class, 'captureLead']);
Route::get('/checkout/success/{order:order_number}', [CartPageController::class, 'thankYou'])->name('checkout.thank-you');

Route::middleware('auth')->group(function (): void {
    Route::post('/products/{product}/reviews', [CatalogController::class, 'storeReview'])->name('catalog.reviews.store');
    Route::get('/orders', [OrderPageController::class, 'index'])->name('orders.index');
    Route::get('/orders/{order}', [OrderPageController::class, 'show'])->name('orders.show');
    Route::get('/orders/{order}/invoice', [OrderPageController::class, 'invoice'])->name('orders.invoice');
    Route::get('/account/addresses', [AccountController::class, 'addresses'])->name('account.addresses');
    Route::post('/account/addresses', [AccountController::class, 'storeAddress'])->name('account.addresses.store');
    Route::put('/account/addresses/{address}', [AccountController::class, 'updateAddress'])->name('account.addresses.update');
    Route::delete('/account/addresses/{address}', [AccountController::class, 'destroyAddress'])->name('account.addresses.destroy');
    Route::get('/account/profile', [AccountController::class, 'profile'])->name('account.profile');
    Route::patch('/account/profile', [AccountController::class, 'updateProfile'])->name('account.profile.update');
});

Route::middleware(['auth', 'role:super-admin,admin,manager'])->prefix('admin')->name('admin.')->group(function (): void {
    Route::get('/', [AdminDashboardController::class, 'index'])->name('dashboard');
    Route::get('/products', [AdminProductController::class, 'index'])->name('products');
    Route::get('/products/create', [AdminProductController::class, 'create'])->name('products.create');
    Route::post('/products', [AdminProductController::class, 'store'])->name('products.store');
    Route::get('/products/{product:slug}', [AdminProductController::class, 'show'])->name('products.show');
    Route::get('/products/{product:slug}/edit', [AdminProductController::class, 'edit'])->name('products.edit');
    Route::put('/products/{product:slug}', [AdminProductController::class, 'update'])->name('products.update');
    Route::delete('/products/{product:slug}', [AdminProductController::class, 'destroy'])->name('products.destroy');
    Route::post('/products/{product:slug}/stock-adjust', [AdminProductController::class, 'adjustStock'])->name('products.stock-adjust');
    Route::get('/categories', [AdminCategoryController::class, 'index'])->name('categories');
    Route::post('/categories', [AdminCategoryController::class, 'store'])->name('categories.store');
    Route::put('/categories/{category}', [AdminCategoryController::class, 'update'])->name('categories.update');
    Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy'])->name('categories.destroy');
    Route::get('/brands', [AdminBrandController::class, 'index'])->name('brands');
    Route::post('/brands', [AdminBrandController::class, 'store'])->name('brands.store');
    Route::put('/brands/{brand}', [AdminBrandController::class, 'update'])->name('brands.update');
    Route::delete('/brands/{brand}', [AdminBrandController::class, 'destroy'])->name('brands.destroy');
    Route::get('/attributes', [AdminAttributeController::class, 'index'])->name('attributes');
    Route::post('/attributes', [AdminAttributeController::class, 'store'])->name('attributes.store');
    Route::put('/attributes/{attribute}', [AdminAttributeController::class, 'update'])->name('attributes.update');
    Route::delete('/attributes/{attribute}', [AdminAttributeController::class, 'destroy'])->name('attributes.destroy');
    Route::get('/inventory', [AdminCatalogController::class, 'inventory'])->name('inventory');
    Route::post('/inventory/{inventory}/adjust', [AdminCatalogController::class, 'adjustInventory'])->name('inventory.adjust');
    Route::get('/stock-adjustments', [AdminCatalogController::class, 'stockAdjustments'])->name('stock-adjustments');
    Route::get('/stock-adjustments/create', [AdminCatalogController::class, 'createStockAdjustment'])->name('stock-adjustments.create');
    Route::get('/stock-adjustments/search', [AdminCatalogController::class, 'searchStockItems'])->name('stock-adjustments.search');
    Route::post('/stock-adjustments', [AdminCatalogController::class, 'storeBulkStockAdjustment'])->name('stock-adjustments.store');
    Route::get('/stock-adjustments/{batch:reference_number}/invoice', [AdminCatalogController::class, 'stockAdjustmentInvoice'])->name('stock-adjustments.invoice');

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
    Route::put('/coupons/{coupon}', [AdminOperationsController::class, 'updateCoupon'])->name('coupons.update');
    Route::delete('/coupons/{coupon}', [AdminOperationsController::class, 'destroyCoupon'])->name('coupons.destroy');
    Route::get('/payments', [AdminOperationsController::class, 'payments'])->name('payments');
    Route::get('/shipping', [AdminOperationsController::class, 'shipping'])->name('shipping');
    Route::post('/shipping', [AdminOperationsController::class, 'storeShippingMethod'])->name('shipping.store');
    Route::put('/shipping/{shippingMethod}', [AdminOperationsController::class, 'updateShippingMethod'])->name('shipping.update');
    Route::delete('/shipping/{shippingMethod}', [AdminOperationsController::class, 'destroyShippingMethod'])->name('shipping.destroy');
    Route::get('/ai', [AdminDashboardController::class, 'aiLogs'])->name('ai');
    Route::get('/audit-logs', [AdminOperationsController::class, 'auditLogs'])->name('audit-logs');
    Route::get('/settings', [AdminOperationsController::class, 'settings'])->name('settings');
    Route::post('/settings', [AdminOperationsController::class, 'updateSettings'])->name('settings.update');
    Route::get('/website/home-header', [AdminOperationsController::class, 'homeHeader'])->name('website.home-header');
    Route::post('/website/home-header', [AdminOperationsController::class, 'updateHomeHeader'])->name('website.home-header.update');
    Route::get('/website/pages', [AdminOperationsController::class, 'websitePages'])->name('website.pages');
    Route::post('/website/pages/{slug}', [AdminOperationsController::class, 'updateWebsitePage'])->name('website.pages.update');
    Route::get('/website/blog', [AdminBlogController::class, 'index'])->name('website.blog');
    Route::post('/website/blog', [AdminBlogController::class, 'store'])->name('website.blog.store');
    Route::put('/website/blog/{blogPost}', [AdminBlogController::class, 'update'])->name('website.blog.update');
    Route::delete('/website/blog/{blogPost}', [AdminBlogController::class, 'destroy'])->name('website.blog.destroy');
    Route::get('/website/contact-messages', [AdminContactMessageController::class, 'index'])->name('website.contact-messages');
    Route::patch('/website/contact-messages/{contactMessage}/read', [AdminContactMessageController::class, 'markRead'])->name('website.contact-messages.read');
    Route::post('/website/contact-messages/{contactMessage}/reply', [AdminContactMessageController::class, 'reply'])->name('website.contact-messages.reply');
    Route::delete('/website/contact-messages/{contactMessage}', [AdminContactMessageController::class, 'destroy'])->name('website.contact-messages.destroy');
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
