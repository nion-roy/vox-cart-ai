<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\AuditLog;
use App\Models\CheckoutLead;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\Setting;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\User;
use App\Support\AdminDateRange;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

class AdminOperationsService
{
    public function __construct(
        private readonly AuditService $audit,
        private readonly CheckoutLeadService $leadService,
        private readonly HomeHeaderService $homeHeaderService,
        private readonly WebsitePageService $websitePageService,
    ) {}

    public function resolvePerPage(Request $request, int $default = 10): int
    {
        $perPage = (int) $request->input('per_page');

        return in_array($perPage, [10, 25, 50, 100], true) ? $perPage : $default;
    }

    public function paginateCustomers(string $search, string $status, int $perPage, ?AdminDateRange $range = null): LengthAwarePaginator
    {
        $query = User::query()
            ->select(['id', 'name', 'email', 'phone', 'preferred_language', 'status', 'last_login_at', 'created_at'])
            ->whereHas('roles', fn ($q) => $q->where('slug', 'customer'))
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when(in_array($status, ['active', 'suspended'], true), fn ($q) => $q->where('status', $status));

        $range?->apply($query, 'created_at');

        return $query
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @throws Throwable
     */
    public function toggleCustomerStatus(User $customer, User $actor, Request $request): User
    {
        DB::beginTransaction();

        try {
            $oldStatus = $customer->status;
            $newStatus = $oldStatus === 'active' ? 'suspended' : 'active';
            $customer->update(['status' => $newStatus]);

            $this->audit->log(
                'customer.status_toggled',
                $actor,
                $customer,
                ['status' => $oldStatus],
                ['status' => $newStatus, 'customer_phone' => $customer->phone],
                $request,
            );

            DB::commit();

            return $customer->refresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function paginateCoupons(string $search, string $status, int $perPage): LengthAwarePaginator
    {
        return Coupon::query()
            ->select(['id', 'code', 'name', 'type', 'value', 'min_order_amount', 'used_count', 'usage_limit', 'starts_at', 'expires_at', 'is_active'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->active())
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function createCoupon(array $data): Coupon
    {
        DB::beginTransaction();

        try {
            $coupon = Coupon::query()->create([
                'code' => strtoupper(trim((string) $data['code'])),
                'name' => trim((string) $data['name']),
                'type' => $data['type'],
                'value' => $data['value'],
                'min_order_amount' => $data['min_order_amount'] ?? 0,
                'usage_limit' => $data['usage_limit'] ?? null,
                'starts_at' => $data['starts_at'] ?? null,
                'expires_at' => $data['expires_at'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            DB::commit();

            return $coupon;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateCoupon(Coupon $coupon, array $data): Coupon
    {
        DB::beginTransaction();

        try {
            $coupon->update([
                'code' => strtoupper(trim((string) $data['code'])),
                'name' => trim((string) $data['name']),
                'type' => $data['type'],
                'value' => $data['value'],
                'min_order_amount' => $data['min_order_amount'] ?? 0,
                'usage_limit' => $data['usage_limit'] ?? null,
                'starts_at' => $data['starts_at'] ?? null,
                'expires_at' => $data['expires_at'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? false),
            ]);

            DB::commit();

            return $coupon->refresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteCoupon(Coupon $coupon): void
    {
        DB::beginTransaction();

        try {
            $coupon->delete();
            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function paginatePayments(string $search, string $gateway, string $status, int $perPage, ?AdminDateRange $range = null): LengthAwarePaginator
    {
        $query = Payment::query()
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
            ->when($status !== '', fn ($q) => $q->where('status', $status));

        $range?->apply($query, 'created_at');

        return $query
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function paginateShippingMethods(string $search, string $status, int $perPage): LengthAwarePaginator
    {
        return ShippingMethod::query()
            ->select(['id', 'shipping_zone_id', 'name', 'code', 'charge', 'estimated_days', 'is_active'])
            ->with('zone:id,name')
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('code', 'like', "%{$search}%");
                });
            })
            ->when($status === 'active', fn ($q) => $q->active())
            ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->orderBy('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @return Collection<int, ShippingZone>
     */
    public function listShippingZones(): Collection
    {
        return ShippingZone::query()->select(['id', 'name'])->orderBy('name')->get();
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function createShippingMethod(array $data): ShippingMethod
    {
        DB::beginTransaction();

        try {
            $method = ShippingMethod::query()->create([
                'shipping_zone_id' => $data['shipping_zone_id'] ?? null,
                'name' => trim((string) $data['name']),
                'code' => trim((string) $data['code']),
                'charge' => $data['charge'],
                'estimated_days' => $data['estimated_days'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            $this->clearShippingCaches();
            DB::commit();

            return $method;
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateShippingMethod(ShippingMethod $shippingMethod, array $data): ShippingMethod
    {
        DB::beginTransaction();

        try {
            $shippingMethod->update([
                'shipping_zone_id' => $data['shipping_zone_id'] ?? null,
                'name' => trim((string) $data['name']),
                'code' => trim((string) $data['code']),
                'charge' => $data['charge'],
                'estimated_days' => $data['estimated_days'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? false),
            ]);

            $this->clearShippingCaches();
            DB::commit();

            return $shippingMethod->refresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteShippingMethod(ShippingMethod $shippingMethod): void
    {
        DB::beginTransaction();

        try {
            $shippingMethod->delete();
            $this->clearShippingCaches();
            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function paginateReviews(string $search, string $status, int $perPage = 10, ?AdminDateRange $range = null): LengthAwarePaginator
    {
        $query = ProductReview::query()
            ->select(['id', 'product_id', 'user_id', 'rating', 'title', 'comment', 'admin_reply', 'replied_at', 'is_approved', 'is_verified_purchase', 'created_at'])
            ->with(['product:id,name,slug', 'user:id,name,phone'])
            ->when($search !== '', function ($query) use ($search): void {
                $query->where(function ($q) use ($search): void {
                    $q->where('title', 'like', "%{$search}%")
                        ->orWhere('comment', 'like', "%{$search}%")
                        ->orWhere('admin_reply', 'like', "%{$search}%")
                        ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('user', function ($uq) use ($search): void {
                            $uq->where('name', 'like', "%{$search}%")
                                ->orWhere('phone', 'like', "%{$search}%");
                        });
                });
            })
            ->when($status === 'pending', fn ($q) => $q->pending())
            ->when($status === 'approved', fn ($q) => $q->approved());

        $range?->apply($query, 'created_at');

        return $query
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @throws Throwable
     */
    public function toggleReviewApproval(ProductReview $review, User $actor, Request $request): ProductReview
    {
        DB::beginTransaction();

        try {
            $oldApproved = $review->is_approved;
            $review->update(['is_approved' => ! $review->is_approved]);
            $this->recalculateProductRating($review->product_id);

            $this->audit->log(
                'review.approval_toggled',
                $actor,
                $review,
                ['is_approved' => $oldApproved],
                ['is_approved' => ! $oldApproved],
                $request,
            );

            DB::commit();

            return $review->refresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function replyReview(ProductReview $review, string $adminReply, User $actor, Request $request): ProductReview
    {
        DB::beginTransaction();

        try {
            $trimmedReply = trim($adminReply);
            $review->update([
                'admin_reply' => $trimmedReply,
                'replied_at' => now(),
                'replied_by' => $actor->id,
                'is_approved' => true,
            ]);
            $this->recalculateProductRating($review->product_id);

            $this->audit->log(
                'review.replied',
                $actor,
                $review,
                null,
                ['admin_reply' => $trimmedReply],
                $request,
            );

            DB::commit();

            return $review->refresh();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @throws Throwable
     */
    public function deleteReview(ProductReview $review, User $actor, Request $request): void
    {
        DB::beginTransaction();

        try {
            $this->audit->log('review.deleted', $actor, $review, ['comment' => $review->comment], null, $request);
            $productId = $review->product_id;
            $review->delete();
            $this->recalculateProductRating($productId);

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @return array{unread_count: int, notifications: \Illuminate\Support\Collection<int, array<string, mixed>>}
     */
    public function pollNotifications(): array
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

        return [
            'unread_count' => AdminNotification::query()->unread()->count(),
            'notifications' => $notifications,
        ];
    }

    public function markNotificationRead(AdminNotification $notification): void
    {
        if (! $notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }
    }

    public function markAllNotificationsRead(): void
    {
        AdminNotification::query()->unread()->update([
            'is_read' => true,
            'read_at' => now(),
        ]);
    }

    public function paginateLeads(string $search, string $status, int $perPage, ?AdminDateRange $range = null): LengthAwarePaginator
    {
        $query = CheckoutLead::query()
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
            );

        $range?->apply($query, 'created_at');

        return $query
            ->latest('last_activity_at')
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @return array{converted_order: Order|null, status: string}
     *
     * @throws Throwable
     */
    public function updateLeadStatus(CheckoutLead $lead, string $nextStatus, User $actor, Request $request): array
    {
        if ($nextStatus === 'converted' && ! $lead->converted_order_id) {
            $order = $this->leadService->convertToOrder($lead, $actor);

            return ['converted_order' => $order, 'status' => 'converted'];
        }

        DB::beginTransaction();

        try {
            $oldStatus = $lead->status;
            $lead->update(['status' => $nextStatus]);

            $this->audit->log(
                'lead.status_updated',
                $actor,
                $lead,
                ['status' => $oldStatus],
                ['status' => $nextStatus, 'phone' => $lead->customer_phone],
                $request,
            );

            DB::commit();

            return ['converted_order' => null, 'status' => $nextStatus];
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    public function paginateAuditLogs(string $search, string $category, int $perPage, ?AdminDateRange $range = null): LengthAwarePaginator
    {
        $query = AuditLog::query()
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
            ->when($category !== '', fn ($q) => $q->where('event', 'like', "{$category}.%"));

        $range?->apply($query, 'created_at');

        return $query
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @return Collection<int, Setting>
     */
    public function listSettings(): Collection
    {
        return Setting::query()
            ->select(['id', 'group', 'key', 'value', 'type', 'is_public'])
            ->orderBy('group')
            ->orderBy('key')
            ->get();
    }

    /**
     * @return array<string, mixed>
     */
    public function getRuntimeConfig(): array
    {
        return [
            'ai_provider' => config('ai.default'),
            'ai_model' => config('ai.model'),
            'ai_configured' => (bool) config('ai.api_key'),
            'voice_default_language' => config('ai.voice.default_language'),
            'currency' => config('voxcart.currency'),
            'payment_default' => config('payment.default'),
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateSetting(array $data, User $actor, Request $request): void
    {
        DB::beginTransaction();

        try {
            $isPublic = in_array($data['group'], ['home_header', 'storefront'], true);

            Setting::query()->updateOrCreate(
                ['key' => $data['key']],
                [
                    'group' => $data['group'],
                    'value' => $data['value'] ?? null,
                    'is_public' => $isPublic,
                ]
            );

            if ($data['group'] === 'home_header') {
                Cache::forget(HomeHeaderService::CACHE_KEY);
            }

            $this->audit->log(
                'settings.updated',
                $actor,
                null,
                null,
                ['group' => $data['group'], 'key' => $data['key']],
                $request,
            );

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateHomeHeader(array $data, User $actor, Request $request): void
    {
        DB::beginTransaction();

        try {
            $this->homeHeaderService->saveHeroConfig($data['slides'], $data['promo_cards']);

            $this->audit->log(
                'settings.home_header_updated',
                $actor,
                null,
                null,
                ['slides_count' => count($data['slides'])],
                $request,
            );

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws Throwable
     */
    public function updateWebsitePage(string $slug, array $data, User $actor, Request $request): void
    {
        DB::beginTransaction();

        try {
            $payload = [
                'slug' => $slug,
                'title' => $data['title'],
                'subtitle' => (string) ($data['subtitle'] ?? ''),
                'content' => (string) ($data['content'] ?? ''),
            ];

            if ($slug === 'contact') {
                $payload['support_email'] = (string) ($data['support_email'] ?? 'support@voxcart.ai');
            }

            if ($slug === 'blog') {
                $payload['posts'] = array_values($data['posts'] ?? []);
            }

            $this->websitePageService->savePage($slug, $payload);

            $this->audit->log(
                'website.page_updated',
                $actor,
                null,
                null,
                ['slug' => $slug],
                $request,
            );

            DB::commit();
        } catch (Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    private function recalculateProductRating(int $productId): void
    {
        $stats = ProductReview::query()
            ->approved()
            ->where('product_id', $productId)
            ->selectRaw('COUNT(*) as total, AVG(rating) as avg_rating')
            ->first();

        Product::query()->where('id', $productId)->update([
            'reviews_count' => (int) ($stats?->total ?? 0),
            'rating_avg' => round((float) ($stats?->avg_rating ?? 0), 2),
        ]);
    }

    private function clearShippingCaches(): void
    {
        Cache::forget('catalog.shipping_methods');
        Cache::forget('ai.store_catalog_context');
    }
}
