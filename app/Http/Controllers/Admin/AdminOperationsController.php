<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\AuditLog;
use App\Models\CheckoutLead;
use App\Models\Coupon;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Setting;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\User;
use App\Services\AuditService;
use App\Services\CheckoutLeadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AdminOperationsController extends Controller
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly CheckoutLeadService $leadService,
    ) {}
    public function customers(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;

        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $customers = User::query()
            ->select(['id', 'name', 'email', 'phone', 'preferred_language', 'status', 'last_login_at', 'created_at'])
            ->whereHas('roles', fn ($q) => $q->where('slug', 'customer'))
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when(in_array($status, ['active', 'suspended'], true), fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Customers', [
            'customers' => $customers,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function toggleCustomerStatus(Request $request, User $customer): RedirectResponse
    {
        $oldStatus = $customer->status;
        $newStatus = $oldStatus === 'active' ? 'suspended' : 'active';
        $customer->update([
            'status' => $newStatus,
        ]);

        $this->audit->log(
            'customer.status_toggled',
            $request->user(),
            $customer,
            ['status' => $oldStatus],
            ['status' => $newStatus, 'customer_phone' => $customer->phone],
            $request,
        );

        return back()->with('success', "Customer status updated to {$customer->status}.");
    }

    public function coupons(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $coupons = Coupon::query()
            ->select(['id', 'code', 'name', 'type', 'value', 'min_order_amount', 'used_count', 'usage_limit', 'starts_at', 'expires_at', 'is_active'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Coupons', [
            'coupons' => $coupons,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeCoupon(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:coupons,code'],
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', 'in:fixed,percentage'],
            'value' => ['required', 'numeric', 'min:1'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
        ]);

        Coupon::query()->create([
            'code' => strtoupper(trim($validated['code'])),
            'name' => trim($validated['name']),
            'type' => $validated['type'],
            'value' => $validated['value'],
            'min_order_amount' => $validated['min_order_amount'] ?? 0,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Coupon created.');
    }

    public function updateCoupon(Request $request, Coupon $coupon): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:coupons,code,'.$coupon->id],
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', 'in:fixed,percentage'],
            'value' => ['required', 'numeric', 'min:1'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'usage_limit' => ['nullable', 'integer', 'min:1'],
            'starts_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after_or_equal:starts_at'],
            'is_active' => ['boolean'],
        ]);

        $coupon->update([
            'code' => strtoupper(trim($validated['code'])),
            'name' => trim($validated['name']),
            'type' => $validated['type'],
            'value' => $validated['value'],
            'min_order_amount' => $validated['min_order_amount'] ?? 0,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'starts_at' => $validated['starts_at'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? false),
        ]);

        return back()->with('success', 'Coupon updated.');
    }

    public function destroyCoupon(Coupon $coupon): RedirectResponse
    {
        $coupon->delete();

        return back()->with('success', 'Coupon deleted.');
    }

    public function payments(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $gateway = trim((string) $request->input('gateway', ''));
        $status = trim((string) $request->input('status', ''));

        $payments = Payment::query()
            ->select(['id', 'order_id', 'gateway', 'reference', 'transaction_id', 'amount', 'currency', 'status', 'paid_at', 'created_at'])
            ->with('order:id,order_number,customer_name')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('reference', 'like', "%{$search}%")
                        ->orWhere('transaction_id', 'like', "%{$search}%")
                        ->orWhereHas('order', fn ($oq) => $oq->where('order_number', 'like', "%{$search}%")->orWhere('customer_name', 'like', "%{$search}%"));
                });
            })
            ->when($gateway !== '', fn ($q) => $q->where('gateway', $gateway))
            ->when($status !== '', fn ($q) => $q->where('status', $status))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Payments', [
            'payments' => $payments,
            'filters' => [
                'search' => $search,
                'gateway' => $gateway,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function shipping(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 10;
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $methods = ShippingMethod::query()
            ->select(['id', 'shipping_zone_id', 'name', 'code', 'charge', 'estimated_days', 'is_active'])
            ->with('zone:id,name')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->orderBy('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Shipping', [
            'methods' => $methods,
            'zones' => ShippingZone::query()->select(['id', 'name'])->orderBy('name')->get(),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeShippingMethod(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'shipping_zone_id' => ['nullable', 'integer', 'exists:shipping_zones,id'],
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:50', 'unique:shipping_methods,code'],
            'charge' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:60'],
            'is_active' => ['boolean'],
        ]);

        ShippingMethod::query()->create([
            'shipping_zone_id' => $validated['shipping_zone_id'] ?? null,
            'name' => trim($validated['name']),
            'code' => trim($validated['code']),
            'charge' => $validated['charge'],
            'estimated_days' => $validated['estimated_days'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        Cache::forget('catalog.shipping_methods');
        Cache::forget('ai.store_catalog_context');

        return back()->with('success', 'Shipping method added.');
    }

    public function updateShippingMethod(Request $request, ShippingMethod $shippingMethod): RedirectResponse
    {
        $validated = $request->validate([
            'shipping_zone_id' => ['nullable', 'integer', 'exists:shipping_zones,id'],
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:50', 'unique:shipping_methods,code,'.$shippingMethod->id],
            'charge' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:60'],
            'is_active' => ['boolean'],
        ]);

        $shippingMethod->update([
            'shipping_zone_id' => $validated['shipping_zone_id'] ?? null,
            'name' => trim($validated['name']),
            'code' => trim($validated['code']),
            'charge' => $validated['charge'],
            'estimated_days' => $validated['estimated_days'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? false),
        ]);

        Cache::forget('catalog.shipping_methods');
        Cache::forget('ai.store_catalog_context');

        return back()->with('success', 'Shipping method updated.');
    }

    public function destroyShippingMethod(ShippingMethod $shippingMethod): RedirectResponse
    {
        $shippingMethod->delete();

        Cache::forget('catalog.shipping_methods');
        Cache::forget('ai.store_catalog_context');

        return back()->with('success', 'Shipping method deleted.');
    }

    public function reviews(Request $request): Response
    {
        $status = trim((string) $request->input('status', ''));

        $reviews = ProductReview::query()
            ->select(['id', 'product_id', 'user_id', 'rating', 'title', 'comment', 'admin_reply', 'replied_at', 'is_approved', 'is_verified_purchase', 'created_at'])
            ->with(['product:id,name,slug', 'user:id,name,phone'])
            ->when($status === 'pending', fn ($q) => $q->where('is_approved', false))
            ->when($status === 'approved', fn ($q) => $q->where('is_approved', true))
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('Admin/Reviews', [
            'reviews' => $reviews,
            'filters' => ['status' => $status],
        ]);
    }

    public function toggleReviewApproval(Request $request, ProductReview $review): RedirectResponse
    {
        $oldApproved = $review->is_approved;
        DB::transaction(function () use ($review): void {
            $review->update(['is_approved' => ! $review->is_approved]);
            $this->recalculateProductRating($review->product_id);
        });

        $this->audit->log(
            'review.approval_toggled',
            $request->user(),
            $review,
            ['is_approved' => $oldApproved],
            ['is_approved' => ! $oldApproved],
            $request,
        );

        return back()->with('success', $review->is_approved ? 'Review approved.' : 'Review set to pending.');
    }

    public function replyReview(Request $request, ProductReview $review): RedirectResponse
    {
        $validated = $request->validate([
            'admin_reply' => ['required', 'string', 'max:1000'],
        ]);

        DB::transaction(function () use ($review, $validated, $request): void {
            $review->update([
                'admin_reply' => trim($validated['admin_reply']),
                'replied_at' => now(),
                'replied_by' => $request->user()->id,
                'is_approved' => true,
            ]);
            $this->recalculateProductRating($review->product_id);
        });

        $this->audit->log(
            'review.replied',
            $request->user(),
            $review,
            null,
            ['admin_reply' => trim($validated['admin_reply'])],
            $request,
        );

        return back()->with('success', 'Reply saved and review approved.');
    }

    public function destroyReview(Request $request, ProductReview $review): RedirectResponse
    {
        $this->audit->log('review.deleted', $request->user(), $review, ['comment' => $review->comment], null, $request);

        DB::transaction(function () use ($review): void {
            $productId = $review->product_id;
            $review->delete();
            $this->recalculateProductRating($productId);
        });

        return back()->with('success', 'Review deleted.');
    }

    private function recalculateProductRating(int $productId): void
    {
        $stats = ProductReview::query()
            ->where('product_id', $productId)
            ->where('is_approved', true)
            ->selectRaw('COUNT(*) as total, AVG(rating) as avg_rating')
            ->first();

        Product::query()->where('id', $productId)->update([
            'reviews_count' => (int) ($stats?->total ?? 0),
            'rating_avg' => round((float) ($stats?->avg_rating ?? 0), 2),
        ]);
    }

    public function pollNotifications(): JsonResponse
    {
        $notifications = AdminNotification::query()
            ->select(['id', 'type', 'title', 'message', 'payload', 'link', 'is_read', 'created_at'])
            ->unread()
            ->latest('id')
            ->limit(20)
            ->get()
            ->map(fn (AdminNotification $n): array => [
                'id' => $n->id,
                'type' => $n->type,
                'title' => $n->title,
                'message' => $n->message,
                'payload' => $n->payload,
                'link' => $n->link,
                'is_read' => $n->is_read,
                'created_at' => $n->created_at?->toIso8601String(),
                'time_ago' => $n->created_at?->diffForHumans(),
            ]);

        $unreadCount = AdminNotification::query()->unread()->count();

        return response()->json([
            'unread_count' => $unreadCount,
            'notifications' => $notifications,
        ]);
    }

    public function markNotificationRead(AdminNotification $notification): JsonResponse
    {
        if (! $notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }

        return response()->json(['ok' => true]);
    }

    public function markAllNotificationsRead(): JsonResponse
    {
        AdminNotification::query()->unread()->update([
            'is_read' => true,
            'read_at' => now(),
        ]);

        return response()->json(['ok' => true]);
    }

    public function leads(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 15;

        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        $leads = CheckoutLead::query()
            ->select(['id', 'customer_name', 'customer_phone', 'customer_email', 'address_line_1', 'district', 'city', 'cart_items', 'cart_total', 'status', 'converted_order_id', 'last_activity_at', 'created_at'])
            ->with('convertedOrder:id,order_number')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('customer_phone', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('city', 'like', "%{$search}%");
                });
            })
            ->when(
                in_array($status, ['incomplete', 'contacted', 'converted', 'lost'], true),
                fn ($q) => $q->where('status', $status),
                fn ($q) => $q->where('status', '!=', 'converted')
            )
            ->latest('last_activity_at')
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/Leads', [
            'leads' => $leads,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function updateLeadStatus(Request $request, CheckoutLead $lead): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:incomplete,contacted,converted,lost'],
        ]);

        if ($validated['status'] === 'converted' && ! $lead->converted_order_id) {
            $order = $this->leadService->convertToOrder($lead, $request->user());

            return redirect()
                ->route('admin.orders.details', $order->order_number)
                ->with('success', "Lead converted to new Order #{$order->order_number}.");
        }

        $oldStatus = $lead->status;
        $lead->update(['status' => $validated['status']]);

        $this->audit->log(
            'lead.status_updated',
            $request->user(),
            $lead,
            ['status' => $oldStatus],
            ['status' => $validated['status'], 'phone' => $lead->customer_phone],
            $request,
        );

        return back()->with('success', "Lead {$lead->customer_phone} marked as {$validated['status']}.");
    }

    public function convertLeadToOrder(Request $request, CheckoutLead $lead): RedirectResponse
    {
        $order = $this->leadService->convertToOrder($lead, $request->user());

        return redirect()
            ->route('admin.orders.details', $order->order_number)
            ->with('success', "Lead converted to new Order #{$order->order_number}.");
    }

    public function bulkLeadAction(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'lead_ids' => ['required', 'array', 'min:1'],
            'lead_ids.*' => ['integer', 'exists:checkout_leads,id'],
            'action' => ['required', 'in:convert,incomplete,contacted,converted,lost'],
        ]);

        $leadIds = array_map('intval', $validated['lead_ids']);
        $action = (string) $validated['action'];

        if (in_array($action, ['convert', 'converted'], true)) {
            $count = $this->leadService->bulkConvert($leadIds, $request->user());

            return redirect()
                ->route('admin.orders')
                ->with('success', "{$count} lead(s) converted to new Orders.");
        }

        $count = $this->leadService->bulkUpdateStatus($leadIds, $action, $request->user());

        return back()->with('success', "{$count} lead(s) marked as {$action}.");
    }

    public function auditLogs(Request $request): Response
    {
        $perPage = in_array((int) $request->input('per_page'), [10, 25, 50, 100], true)
            ? (int) $request->input('per_page')
            : 15;

        $search = trim((string) $request->input('search', ''));
        $category = trim((string) $request->input('category', ''));

        $logs = AuditLog::query()
            ->select(['id', 'user_id', 'event', 'auditable_type', 'auditable_id', 'old_values', 'new_values', 'ip_address', 'created_at'])
            ->with('user:id,name,phone,email')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('event', 'like', "%{$search}%")
                        ->orWhere('ip_address', 'like', "%{$search}%")
                        ->orWhere('auditable_type', 'like', "%{$search}%")
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$search}%")->orWhere('phone', 'like', "%{$search}%"));
                });
            })
            ->when($category !== '', fn ($q) => $q->where('event', 'like', "{$category}.%"))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('Admin/AuditLogs', [
            'logs' => $logs,
            'filters' => [
                'search' => $search,
                'category' => $category,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function settings(): Response
    {
        $settings = Setting::query()
            ->select(['id', 'group', 'key', 'value', 'type', 'is_public'])
            ->orderBy('group')
            ->orderBy('key')
            ->get();

        return Inertia::render('Admin/Settings', [
            'settings' => $settings,
            'runtime' => [
                'ai_provider' => config('ai.default'),
                'ai_model' => config('ai.model'),
                'ai_configured' => (bool) config('ai.api_key'),
                'voice_default_language' => config('ai.voice.default_language'),
                'currency' => config('voxcart.currency'),
                'payment_default' => config('payment.default'),
            ],
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'key' => ['required', 'string', 'max:120'],
            'group' => ['required', 'string', 'max:60'],
            'value' => ['nullable', 'string', 'max:2000'],
        ]);

        Setting::query()->updateOrCreate(
            ['key' => $validated['key']],
            [
                'group' => $validated['group'],
                'value' => $validated['value'],
                'is_public' => false,
            ]
        );

        $this->audit->log(
            'settings.updated',
            $request->user(),
            null,
            null,
            ['group' => $validated['group'], 'key' => $validated['key']],
            $request,
        );

        return back()->with('success', 'Setting saved.');
    }
}
