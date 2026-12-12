<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Payment;
use App\Models\Setting;
use App\Models\ShippingMethod;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminOperationsController extends Controller
{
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

    public function toggleCustomerStatus(User $customer): RedirectResponse
    {
        $customer->update([
            'status' => $customer->status === 'active' ? 'suspended' : 'active',
        ]);

        return back()->with('success', "Customer status updated to {$customer->status}.");
    }

    public function coupons(): Response
    {
        $coupons = Coupon::query()
            ->select(['id', 'code', 'name', 'type', 'value', 'min_order_amount', 'used_count', 'usage_limit', 'expires_at', 'is_active'])
            ->latest('id')
            ->paginate(20);

        return Inertia::render('Admin/Coupons', [
            'coupons' => $coupons,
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
        ]);

        Coupon::query()->create([
            'code' => strtoupper(trim($validated['code'])),
            'name' => $validated['name'],
            'type' => $validated['type'],
            'value' => $validated['value'],
            'min_order_amount' => $validated['min_order_amount'] ?? 0,
            'usage_limit' => $validated['usage_limit'] ?? null,
            'is_active' => true,
        ]);

        return back()->with('success', 'Coupon created.');
    }

    public function payments(): Response
    {
        $payments = Payment::query()
            ->select(['id', 'order_id', 'gateway', 'reference', 'transaction_id', 'amount', 'currency', 'status', 'paid_at', 'created_at'])
            ->with('order:id,order_number,customer_name')
            ->latest('id')
            ->paginate(20);

        return Inertia::render('Admin/Payments', [
            'payments' => $payments,
        ]);
    }

    public function shipping(): Response
    {
        $methods = ShippingMethod::query()
            ->select(['id', 'shipping_zone_id', 'name', 'code', 'charge', 'estimated_days', 'is_active'])
            ->with('zone:id,name')
            ->orderBy('id')
            ->get();

        return Inertia::render('Admin/Shipping', [
            'methods' => $methods,
        ]);
    }

    public function storeShippingMethod(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:50', 'unique:shipping_methods,code'],
            'charge' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:60'],
        ]);

        ShippingMethod::query()->create([
            'name' => $validated['name'],
            'code' => $validated['code'],
            'charge' => $validated['charge'],
            'estimated_days' => $validated['estimated_days'] ?? null,
            'is_active' => true,
        ]);

        return back()->with('success', 'Shipping method added.');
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

        return back()->with('success', 'Setting saved.');
    }
}
