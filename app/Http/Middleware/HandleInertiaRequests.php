<?php

namespace App\Http\Middleware;

use App\Models\Brand;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Category;
use App\Services\CartService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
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
                    'preferred_language' => $user->preferred_language,
                    'is_admin' => $isAdmin,
                    'roles' => $roleSlugs,
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
            'cart_count' => function () use ($request, $user): int {
                $cartId = null;
                if ($user) {
                    $cartId = Cart::query()->where('user_id', $user->id)->value('id');
                } else {
                    $token = $this->cartService->resolveGuestToken($request);
                    if ($token) {
                        $cartId = Cart::query()->where('guest_token', $token)->value('id');
                    }
                }

                return $cartId ? (int) CartItem::query()->where('cart_id', $cartId)->sum('quantity') : 0;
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
        ];
    }
}
