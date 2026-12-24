<?php

namespace App\Http\Middleware;

use App\Models\Brand;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Category;
use App\Services\CartService;
use App\Support\AdminDateRange;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    public function __construct(
        private readonly CartService $cartService,
    ) {}
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $roleSlugs = [];
        $isAdmin = false;

        if ($user) {
            $user->loadMissing('roles:id,slug');
            $roleSlugs = $user->roles->pluck('slug')->all();
            $isAdmin = count(array_intersect($roleSlugs, ['super-admin', 'admin', 'manager'])) > 0;
        }

        return [
            ...parent::share($request),
            'app' => [
                'name' => config('app.name', 'VoxCart AI'),
                'currency' => config('voxcart.currency', 'BDT'),
                'currencySymbol' => config('voxcart.currency_symbol', '৳'),
                'voiceDefaultLanguage' => config('ai.voice.default_language', 'en-US'),
                'voiceSupportedLanguages' => config('ai.voice.supported_languages', ['en-US', 'bn-BD']),
                'ttsEnabled' => config('ai.voice.tts_enabled', true),
                'supportPhone' => config('voxcart.support_phone', '+8801700000000'),
                'supportWhatsapp' => config('voxcart.support_whatsapp', '8801700000000'),
                'supportMessenger' => config('voxcart.support_messenger', 'voxcart.ai'),
            ],
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'avatar_url' => $user->avatar_url,
                    'preferred_language' => $user->preferred_language,
                    'is_admin' => $isAdmin,
                    'roles' => $roleSlugs,
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->hasSession() ? $request->session()->get('success') : null,
                'error' => fn () => $request->hasSession() ? $request->session()->get('error') : null,
                'warning' => fn () => $request->hasSession() ? $request->session()->get('warning') : null,
                'info' => fn () => $request->hasSession() ? $request->session()->get('info') : null,
            ],
            'cart_count' => function () use ($request, $user): int {
                $query = DB::table('cart_items')
                    ->join('carts', 'carts.id', '=', 'cart_items.cart_id');

                if ($user) {
                    return (int) $query->where('carts.user_id', $user->id)->sum('cart_items.quantity');
                }

                $token = $this->cartService->resolveGuestToken($request);
                if (! $token) {
                    return 0;
                }

                return (int) $query->where('carts.guest_token', $token)->sum('cart_items.quantity');
            },
            'nav_categories' => fn () => Cache::remember('catalog.nav_categories', 300, fn () => Category::query()
                ->active()
                ->navbar()
                ->select(['id', 'name', 'slug', 'parent_id'])
                ->orderBy('sort_order')
                ->orderBy('name')
                ->limit(14)
                ->get()
                ->toArray()),
            'nav_brands' => fn () => Cache::remember('catalog.nav_brands', 300, fn () => Brand::query()
                ->active()
                ->select(['id', 'name', 'slug'])
                ->orderBy('name')
                ->limit(16)
                ->get()
                ->toArray()),
            'admin_date_filter' => $request->is('admin*') && $request->hasSession()
                ? fn () => AdminDateRange::fromRequest($request)->toArray()
                : null,
        ];
    }
}
