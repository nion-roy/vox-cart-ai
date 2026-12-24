<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\BulkLeadActionRequest;
use App\Http\Requests\Admin\ReplyProductReviewRequest;
use App\Http\Requests\Admin\StoreCouponRequest;
use App\Http\Requests\Admin\StoreShippingMethodRequest;
use App\Http\Requests\Admin\UpdateCouponRequest;
use App\Http\Requests\Admin\UpdateHomeHeaderRequest;
use App\Http\Requests\Admin\UpdateLeadStatusRequest;
use App\Http\Requests\Admin\UpdateSettingRequest;
use App\Http\Requests\Admin\UpdateShippingMethodRequest;
use App\Http\Requests\Admin\UpdateWebsitePageRequest;
use App\Models\AdminNotification;
use App\Models\CheckoutLead;
use App\Models\Coupon;
use App\Models\ProductReview;
use App\Models\ShippingMethod;
use App\Models\User;
use App\Services\AdminOperationsService;
use App\Services\CheckoutLeadService;
use App\Services\HomeHeaderService;
use App\Services\WebsitePageService;
use App\Support\AdminDateRange;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminOperationsController extends Controller
{
    public function __construct(
        private readonly AdminOperationsService $operations,
        private readonly CheckoutLeadService $leadService,
    ) {}

    public function customers(Request $request): Response
    {
        $perPage = $this->operations->resolvePerPage($request, 10);
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Customers', [
            'customers' => $this->operations->paginateCustomers($search, $status, $perPage, AdminDateRange::fromRequest($request)),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function toggleCustomerStatus(Request $request, User $customer): RedirectResponse
    {
        $updated = $this->operations->toggleCustomerStatus($customer, $request->user(), $request);

        return back()->with('success', "Customer status updated to {$updated->status}.");
    }

    public function coupons(Request $request): Response
    {
        $perPage = $this->operations->resolvePerPage($request, 10);
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Coupons', [
            'coupons' => $this->operations->paginateCoupons($search, $status, $perPage),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeCoupon(StoreCouponRequest $request): RedirectResponse
    {
        $this->operations->createCoupon($request->validated());

        return back()->with('success', 'Coupon created.');
    }

    public function updateCoupon(UpdateCouponRequest $request, Coupon $coupon): RedirectResponse
    {
        $this->operations->updateCoupon($coupon, $request->validated());

        return back()->with('success', 'Coupon updated.');
    }

    public function destroyCoupon(Coupon $coupon): RedirectResponse
    {
        $this->operations->deleteCoupon($coupon);

        return back()->with('success', 'Coupon deleted.');
    }

    public function payments(Request $request): Response
    {
        $perPage = $this->operations->resolvePerPage($request, 10);
        $search = trim((string) $request->input('search', ''));
        $gateway = trim((string) $request->input('gateway', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Payments', [
            'payments' => $this->operations->paginatePayments($search, $gateway, $status, $perPage, AdminDateRange::fromRequest($request)),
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
        $perPage = $this->operations->resolvePerPage($request, 10);
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Shipping', [
            'methods' => $this->operations->paginateShippingMethods($search, $status, $perPage),
            'zones' => $this->operations->listShippingZones(),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function storeShippingMethod(StoreShippingMethodRequest $request): RedirectResponse
    {
        $this->operations->createShippingMethod($request->validated());

        return back()->with('success', 'Shipping method added.');
    }

    public function updateShippingMethod(UpdateShippingMethodRequest $request, ShippingMethod $shippingMethod): RedirectResponse
    {
        $this->operations->updateShippingMethod($shippingMethod, $request->validated());

        return back()->with('success', 'Shipping method updated.');
    }

    public function destroyShippingMethod(ShippingMethod $shippingMethod): RedirectResponse
    {
        $this->operations->deleteShippingMethod($shippingMethod);

        return back()->with('success', 'Shipping method deleted.');
    }

    public function reviews(Request $request): Response
    {
        $perPage = $this->operations->resolvePerPage($request, 10);
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Reviews', [
            'reviews' => $this->operations->paginateReviews($search, $status, $perPage, AdminDateRange::fromRequest($request)),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function toggleReviewApproval(Request $request, ProductReview $review): RedirectResponse
    {
        $updated = $this->operations->toggleReviewApproval($review, $request->user(), $request);

        return back()->with('success', $updated->is_approved ? 'Review approved.' : 'Review set to pending.');
    }

    public function replyReview(ReplyProductReviewRequest $request, ProductReview $review): RedirectResponse
    {
        $this->operations->replyReview(
            $review,
            $request->string('admin_reply')->toString(),
            $request->user(),
            $request,
        );

        return back()->with('success', 'Reply saved and review approved.');
    }

    public function destroyReview(Request $request, ProductReview $review): RedirectResponse
    {
        $this->operations->deleteReview($review, $request->user(), $request);

        return back()->with('success', 'Review deleted.');
    }

    public function pollNotifications(): JsonResponse
    {
        return response()->json($this->operations->pollNotifications());
    }

    public function markNotificationRead(AdminNotification $notification): JsonResponse
    {
        $this->operations->markNotificationRead($notification);

        return response()->json(['ok' => true]);
    }

    public function markAllNotificationsRead(): JsonResponse
    {
        $this->operations->markAllNotificationsRead();

        return response()->json(['ok' => true]);
    }

    public function leads(Request $request): Response
    {
        $perPage = $this->operations->resolvePerPage($request, 15);
        $search = trim((string) $request->input('search', ''));
        $status = trim((string) $request->input('status', ''));

        return Inertia::render('Admin/Leads', [
            'leads' => $this->operations->paginateLeads($search, $status, $perPage, AdminDateRange::fromRequest($request)),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function updateLeadStatus(UpdateLeadStatusRequest $request, CheckoutLead $lead): RedirectResponse
    {
        $result = $this->operations->updateLeadStatus(
            $lead,
            $request->string('status')->toString(),
            $request->user(),
            $request,
        );

        if ($result['converted_order']) {
            return redirect()
                ->route('admin.orders.details', $result['converted_order']->order_number)
                ->with('success', "Lead converted to new Order #{$result['converted_order']->order_number}.");
        }

        return back()->with('success', "Lead {$lead->customer_phone} marked as {$result['status']}.");
    }

    public function convertLeadToOrder(Request $request, CheckoutLead $lead): RedirectResponse
    {
        $order = $this->leadService->convertToOrder($lead, $request->user());

        return redirect()
            ->route('admin.orders.details', $order->order_number)
            ->with('success', "Lead converted to new Order #{$order->order_number}.");
    }

    public function bulkLeadAction(BulkLeadActionRequest $request): RedirectResponse
    {
        $validated = $request->validated();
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
        $perPage = $this->operations->resolvePerPage($request, 15);
        $search = trim((string) $request->input('search', ''));
        $category = trim((string) $request->input('category', ''));

        return Inertia::render('Admin/AuditLogs', [
            'logs' => $this->operations->paginateAuditLogs($search, $category, $perPage, AdminDateRange::fromRequest($request)),
            'filters' => [
                'search' => $search,
                'category' => $category,
                'per_page' => $perPage,
            ],
        ]);
    }

    public function settings(): Response
    {
        return Inertia::render('Admin/Settings', [
            'settings' => $this->operations->listSettings(),
            'runtime' => $this->operations->getRuntimeConfig(),
        ]);
    }

    public function updateSettings(UpdateSettingRequest $request): RedirectResponse
    {
        $this->operations->updateSetting($request->validated(), $request->user(), $request);

        return back()->with('success', 'Setting saved.');
    }

    public function homeHeader(HomeHeaderService $homeHeaderService): Response
    {
        return Inertia::render('Admin/Website/HomeHeader', [
            'homeHeader' => $homeHeaderService->getHeroConfig(),
        ]);
    }

    public function updateHomeHeader(UpdateHomeHeaderRequest $request): RedirectResponse
    {
        $this->operations->updateHomeHeader($request->validated(), $request->user(), $request);

        return back()->with('success', 'Home header & promo cards updated.');
    }

    public function websitePages(WebsitePageService $pageService): Response
    {
        return Inertia::render('Admin/Website/Pages', [
            'pages' => $pageService->getAllPages(),
        ]);
    }

    public function updateWebsitePage(UpdateWebsitePageRequest $request, string $slug): RedirectResponse
    {
        abort_unless(in_array($slug, WebsitePageService::SLUGS, true), 404);

        $this->operations->updateWebsitePage($slug, $request->validated(), $request->user(), $request);

        return back()->with('success', 'Website page updated.');
    }
}
