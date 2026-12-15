<?php

namespace App\Services\AI;

use App\Http\Resources\CartResource;
use App\Http\Resources\ProductResource;
use App\Models\AiActionLog;
use App\Models\AiConversation;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ShippingMethod;
use App\Models\User;
use App\Models\UserAddress;
use App\Services\CartService;
use App\Services\CatalogService;
use App\Services\CheckoutService;
use App\Services\OrderService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;

class ActionDispatcher
{
    public function __construct(
        private readonly CatalogService $catalogService,
        private readonly CartService $cartService,
        private readonly CheckoutService $checkoutService,
        private readonly OrderService $orderService,
        private readonly ContextResolver $contextResolver,
        private readonly ConfirmationService $confirmationService,
    ) {}

    /**
     * Execute a validated AI intent through trusted Laravel services.
     *
     * @param  array<string, mixed>  $validatedIntent
     * @return array<string, mixed>
     */
    public function dispatch(
        AiConversation $conversation,
        array $validatedIntent,
        ?User $user,
        ?string $guestToken,
    ): array {
        $intent = $validatedIntent['intent'];
        $params = $validatedIntent['parameters'];
        $language = $validatedIntent['language'];
        $isBangla = str_starts_with($language, 'bn');
        $state = $conversation->context_state ?? [];

        $result = match ($intent) {
            'search_products', 'recommend_products' => $this->handleSearch($validatedIntent, $params, $state, $isBangla),
            'compare_products', 'get_product_details' => $this->handleProductLookup($conversation, $params, $state, $isBangla),
            'show_product_images' => $this->handleShowProductImages($conversation, $validatedIntent, $params, $state, $isBangla),
            'add_to_cart' => $this->handleAddToCart($conversation, $params, $user, $guestToken, $state, $isBangla),
            'remove_from_cart' => $this->handleRemoveFromCart($params, $user, $guestToken, $isBangla),
            'view_cart' => $this->handleViewCart($user, $guestToken, $isBangla),
            'apply_coupon' => $this->handleApplyCoupon($params, $user, $guestToken, $isBangla),
            'start_checkout' => $this->handleStartCheckout($conversation, $params, $user, $guestToken, $state, $isBangla),
            'provide_checkout_info' => $this->handleProvideCheckoutInfo($params, $user, $guestToken, $state, $isBangla),
            'place_order' => $this->handleCheckoutOrPlaceOrder($conversation, $params, $user, $guestToken, $state, $isBangla),
            'select_payment_method' => $this->handleSelectPaymentMethod($params, $state, $isBangla),
            'select_address' => $this->handleSelectAddress($user, $state, $isBangla),
            'get_order_status' => $this->handleOrderStatus($conversation, $user, $state, $isBangla),
            'get_order_history' => $this->handleOrderHistory($user, $state, $isBangla),
            'cancel_order' => $this->handleCancelOrderConfirmation($conversation, $user, $guestToken, $isBangla),
            'ask_general_question' => $this->handleGeneralQuestion($validatedIntent, $params, $isBangla),
            'clarify_request' => [
                'status' => 'executed',
                'reply' => $validatedIntent['response_text'] ?: ($isBangla
                    ? 'আমি আপনাকে পণ্য খুঁজতে, কার্টে যোগ করতে এবং অর্ডার ট্র্যাক করতে সাহায্য করতে পারি।'
                    : 'I can help you search products, compare prices, manage your cart, and track orders.'),
                'data' => [],
            ],
            default => [
                'status' => 'clarification_required',
                'reply' => $isBangla ? 'দয়া করে আপনার অনুরোধটি আরেকটু স্পষ্ট করে বলুন।' : 'Could you please clarify what you would like me to do?',
                'data' => [],
            ],
        };

        if (isset($result['new_state'])) {
            $conversation->update(['context_state' => array_merge($state, $result['new_state'])]);
            unset($result['new_state']);
        }

        AiActionLog::query()->create([
            'ai_conversation_id' => $conversation->id,
            'user_id' => $user?->id,
            'intent' => $intent,
            'parameters' => $params,
            'status' => $result['status'] ?? 'executed',
            'result_summary' => $result['reply'] ?? null,
        ]);

        return $result;
    }

    /**
     * Execute a previously confirmed high-impact action.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public function executeConfirmed(string $intent, array $payload, ?User $user): array
    {
        if ($intent === 'place_order') {
            $order = $this->checkoutService->placeOrder(
                $user,
                $payload['guest_token'] ?? null,
                $payload['checkout_payload']
            );

            return [
                'status' => 'executed',
                'reply' => "Order {$order->order_number} has been confirmed! Total: ৳".number_format((float) $order->grand_total, 0).'.',
                'data' => [
                    'order_id' => $order->id,
                    'order_number' => $order->order_number,
                    'status' => $order->status,
                    'order_url' => "/checkout/success/{$order->order_number}",
                    'navigate_to' => "/checkout/success/{$order->order_number}",
                ],
            ];
        }

        if ($intent === 'cancel_order') {
            $orderId = (int) ($payload['order_id'] ?? 0);
            $order = Order::query()->findOrFail($orderId);
            if ($user) {
                Gate::authorize('cancel', $order);
            }

            $updated = $this->orderService->transitionStatus($order, 'cancelled', $user, 'Cancelled via Voice AI confirmation');

            return [
                'status' => 'executed',
                'reply' => "Order {$updated->order_number} has been cancelled and stock restored.",
                'data' => ['order_number' => $updated->order_number, 'status' => $updated->status],
            ];
        }

        return [
            'status' => 'failed',
            'reply' => 'Unsupported confirmed action.',
            'data' => [],
        ];
    }

    private function handleSearch(array $validatedIntent, array $params, array $state, bool $isBangla): array
    {
        $query = $params['query'] ?? null;
        $category = $params['category'] ?? null;
        $brand = $params['brand'] ?? null;
        $maxPrice = $params['max_price'] ?? null;
        $minPrice = $params['min_price'] ?? null;

        if ($query === null && $category === null && $brand === null && $maxPrice === null && $minPrice === null) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla
                    ? 'আপনি কোন পণ্য বা ক্যাটাগরি খুঁজছেন? পণ্যের নাম, ক্যাটাগরি অথবা বাজেট বললে আমি খুঁজে দিচ্ছি।'
                    : 'Which product or category are you looking for? Tell me a product name, category, or budget and I will find it.',
                'data' => ['products' => []],
            ];
        }

        // Dynamically resolve generic category words against active DB categories
        if (is_string($query)) {
            $cleanedQ = trim((string) preg_replace('/\b(best|good|top|cheap|budget|new|latest|valo|bhalo|sosta)\b/iu', '', $query));
            $cleanedQ = trim((string) preg_replace('/\s+/u', ' ', $cleanedQ));
            $lowerQ = mb_strtolower($cleanedQ);

            $activeCategories = Cache::remember('ai.active_categories_map', 300, fn () => Category::query()
                ->active()
                ->get(['name', 'slug'])
                ->map(fn (Category $c) => ['name' => mb_strtolower($c->name), 'slug' => $c->slug])
                ->all());

            foreach ($activeCategories as $cat) {
                $tokens = array_filter(preg_split('/[\s&\-_]+/u', $cat['name']) ?: [], fn (string $t): bool => mb_strlen($t) >= 3);
                foreach ($tokens as $token) {
                    $singular = rtrim($token, 's');
                    if ($lowerQ === $token || $lowerQ === $singular || $lowerQ === $singular.'s' || $lowerQ === $cat['name'] || $lowerQ === $cat['slug']) {
                        $category = $category ?: $cat['slug'];
                        $query = null;
                        break 2;
                    }
                }
            }
        }

        $products = $this->catalogService->search([
            'q' => $query,
            'category' => $category,
            'brand' => $brand,
            'max_price' => $maxPrice,
            'min_price' => $minPrice,
            'sort' => $params['sort'] ?? 'relevance',
        ], 6);

        $collection = $products->getCollection();

        // Fallback 1: if multi-word query (e.g., "Samsung Galaxy A50") has no exact match,
        // try individual meaningful keywords so customers see closest alternatives.
        if ($collection->isEmpty() && is_string($query) && str_contains(trim($query), ' ')) {
            $tokens = array_values(array_filter(
                preg_split('/\s+/u', trim($query)) ?: [],
                fn (string $t): bool => mb_strlen($t) >= 3
            ));

            foreach ($tokens as $token) {
                $fallback = $this->catalogService->search([
                    'q' => $token,
                    'category' => $category,
                    'max_price' => $params['max_price'] ?? null,
                    'sort' => $params['sort'] ?? 'relevance',
                ], 6);

                if ($fallback->getCollection()->isNotEmpty()) {
                    $collection = $fallback->getCollection();
                    break;
                }
            }
        }

        // Fallback 2: if category is known (e.g. smartphones) but query had extra words, return category products.
        if ($collection->isEmpty() && $category) {
            $collection = $this->catalogService->search([
                'category' => $category,
                'max_price' => $params['max_price'] ?? null,
                'sort' => $params['sort'] ?? 'relevance',
            ], 6)->getCollection();
        }

        $ids = $collection->pluck('id')->all();

        if ($collection->isEmpty()) {
            return [
                'status' => 'executed',
                'reply' => $isBangla ? 'দুঃখিত, এই মুহূর্তে এমন কোনো পণ্য পাওয়া যায়নি।' : 'Sorry, I could not find matching products right now.',
                'data' => ['products' => []],
            ];
        }

        $top = $collection->first();
        $reply = $isBangla
            ? "{$collection->count()}টি পণ্য পাওয়া গেছে। সেরা অপশন: {$top->name} (৳".number_format($top->effective_price, 0).", রেটিং {$top->rating_avg}★)।"
            : "Found {$collection->count()} products. Top choice: {$top->name} at ৳".number_format($top->effective_price, 0)." ({$top->rating_avg}★).";

        return [
            'status' => 'executed',
            'reply' => $reply,
            'data' => ['products' => ProductResource::collection($collection)->resolve()],
            'new_state' => [
                'last_product_ids' => $ids,
                'last_focused_product_id' => $top->id,
            ],
        ];
    }

    private function handleProductLookup(AiConversation $conversation, array $params, array $state, bool $isBangla): array
    {
        $product = $this->contextResolver->resolveProduct($conversation, $params['reference'] ?? 'current');
        if (! $product) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla ? 'আপনি কোন পণ্যটি দেখতে চান?' : 'Which product would you like to check?',
                'data' => [],
            ];
        }

        $product->load([
            'category:id,name,slug',
            'brand:id,name,slug',
            'images',
            'inventories',
            'variants' => fn ($q) => $q->active()->with('inventory'),
        ]);

        $priceFormatted = number_format((float) $product->effective_price, 0);

        $variantLines = $product->variants->map(function ($v) {
            $vPrice = number_format((float) $v->effective_price, 0);

            return "• {$v->name}: ৳{$vPrice}";
        })->implode("\n");

        $specsText = '';
        if (! empty($product->specifications) && is_array($product->specifications)) {
            $specsText = collect($product->specifications)
                ->map(fn ($val, $key) => "{$key}: {$val}")
                ->implode(', ');
        }

        if ($isBangla) {
            $reply = "{$product->name}-এর বর্তমান দাম ৳{$priceFormatted}।";
            if ($variantLines !== '') {
                $reply .= "\nভ্যারিয়েন্টসমূহ:\n{$variantLines}";
            } else {
                $reply .= "\nএটির একটি স্ট্যান্ডার্ড ভ্যারিয়েন্ট রয়েছে।";
            }
            if ($specsText !== '') {
                $reply .= "\nমূল ফিচার: {$specsText}।";
            }
        } else {
            $reply = "{$product->name} is priced at ৳{$priceFormatted}.";
            if ($variantLines !== '') {
                $reply .= "\nAvailable variants:\n{$variantLines}";
            } else {
                $reply .= "\nThis comes in 1 standard edition.";
            }
            if ($specsText !== '') {
                $reply .= "\nKey specs: {$specsText}.";
            }
        }

        return [
            'status' => 'executed',
            'reply' => $reply,
            'data' => [],
            'new_state' => [
                'last_focused_product_id' => $product->id,
                'last_product_ids' => [$product->id],
            ],
        ];
    }

    private function handleShowProductImages(
        AiConversation $conversation,
        array $validatedIntent,
        array $params,
        array $state,
        bool $isBangla,
    ): array {
        $product = null;
        if (! empty($params['query'])) {
            $product = $this->catalogService->search(['q' => (string) $params['query']], 1)->getCollection()->first();
        }

        if (! $product) {
            $product = $this->contextResolver->resolveProduct($conversation, $params['reference'] ?? 'current');
        }

        if (! $product) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla ? 'আপনি কোন প্রোডাক্টের ছবি দেখতে চান বলুন?' : 'Which product image would you like to see?',
                'data' => [],
            ];
        }

        $product->load(['images']);
        $images = $product->images->values();
        if ($images->isEmpty()) {
            return [
                'status' => 'executed',
                'reply' => $isBangla ? "{$product->name}-এর কোনো ছবি পাওয়া যায়নি।" : "No images available for {$product->name}.",
                'data' => [],
            ];
        }

        $action = (string) ($params['image_action'] ?? 'show');
        $index = (int) ($state['last_image_index'] ?? 0);
        $zoom = (float) ($state['last_image_zoom'] ?? 1.0);
        $pan = (string) ($state['last_image_pan'] ?? 'center');

        if ($action === 'show' || $action === 'main') {
            $index = 0;
            $zoom = 1.0;
            $pan = 'center';
        } elseif ($action === 'right' || $action === 'next') {
            if ($images->count() > 1) {
                $index = ($index + 1) % $images->count();
            } else {
                $pan = 'right';
                $zoom = max($zoom, 1.45);
            }
        } elseif ($action === 'left' || $action === 'prev') {
            if ($images->count() > 1) {
                $index = ($index - 1 + $images->count()) % $images->count();
            } else {
                $pan = 'left';
                $zoom = max($zoom, 1.45);
            }
        } elseif ($action === 'zoom_in' || $action === 'camera') {
            $zoom = $zoom >= 1.8 ? 2.2 : 1.8;
            if ($action === 'camera') {
                $pan = 'top';
            }
        } elseif ($action === 'zoom_out') {
            $zoom = 1.0;
            $pan = 'center';
        }

        $currentImg = $images->get($index) ?? $images->first();
        $llmReply = $this->pickDynamicReply($validatedIntent, $isBangla);
        $reply = $llmReply !== ''
            ? $llmReply
            : ($isBangla
                ? "{$product->name}-এর ছবি দেখানো হচ্ছে।"
                : "Here is the image view for {$product->name}.");

        return [
            'status' => 'executed',
            'reply' => $reply,
            'data' => [
                'image_preview' => [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'product_slug' => $product->slug,
                    'url' => $currentImg->url,
                    'index' => $index + 1,
                    'total' => $images->count(),
                    'zoom' => $zoom,
                    'pan' => $pan,
                ],
            ],
            'new_state' => [
                'last_focused_product_id' => $product->id,
                'last_image_index' => $index,
                'last_image_zoom' => $zoom,
                'last_image_pan' => $pan,
            ],
        ];
    }

    private function resolveTargetProduct(AiConversation $conversation, array $params): ?Product
    {
        if (! empty($params['query'])) {
            $found = $this->catalogService->search(['q' => (string) $params['query']], 1)->getCollection()->first();
            if ($found) {
                return $found;
            }
        }

        return $this->contextResolver->resolveProduct($conversation, (string) ($params['reference'] ?? 'current'));
    }

    private function resolveDefaultVariantId(Product $product): ?int
    {
        if ($product->product_type !== 'variable') {
            return null;
        }

        $variants = $product->variants()
            ->active()
            ->with('inventory:id,product_id,product_variant_id,quantity,reserved_quantity')
            ->get(['id', 'product_id']);

        $inStock = $variants->first(fn ($v) => $v->inventory && ($v->inventory->quantity - $v->inventory->reserved_quantity) > 0);

        return ($inStock ?? $variants->first())?->id;
    }

    private function handleAddToCart(
        AiConversation $conversation,
        array $params,
        ?User $user,
        ?string $guestToken,
        array $state,
        bool $isBangla,
    ): array {
        $product = $this->resolveTargetProduct($conversation, $params);
        if (! $product) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla ? 'কোন পণ্যটি কার্টে যোগ করতে চান তা বলুন।' : 'Please tell me which product you want to add to your cart.',
                'data' => [],
            ];
        }

        $qty = max(1, min(20, (int) ($params['quantity'] ?? 1)));
        $cart = $this->cartService->addItem($user, $guestToken, $product->id, $this->resolveDefaultVariantId($product), $qty);

        return [
            'status' => 'executed',
            'reply' => $isBangla
                ? "{$product->name} ({$qty}টি) আপনার কার্টে যোগ করা হয়েছে।"
                : "Added {$qty} × {$product->name} to your cart.",
            'data' => ['cart' => (new CartResource($cart))->resolve()],
            'new_state' => ['last_focused_product_id' => $product->id],
        ];
    }

    private function handleRemoveFromCart(array $params, ?User $user, ?string $guestToken, bool $isBangla): array
    {
        $cart = $this->cartService->resolveCart($user, $guestToken);
        $item = $this->contextResolver->resolveCartItem($cart, $params['reference'] ?? 'last');

        if (! $item) {
            return [
                'status' => 'executed',
                'reply' => $isBangla ? 'আপনার কার্টে কোনো পণ্য নেই।' : 'Your cart is already empty.',
                'data' => [],
            ];
        }

        $name = $item->product->name;
        $updated = $this->cartService->removeItem($cart, $item, $user);

        return [
            'status' => 'executed',
            'reply' => $isBangla ? "{$name} কার্ট থেকে সরানো হয়েছে।" : "Removed {$name} from your cart.",
            'data' => ['cart' => (new CartResource($updated))->resolve()],
        ];
    }

    private function handleViewCart(?User $user, ?string $guestToken, bool $isBangla): array
    {
        $cart = $this->cartService->resolveCart($user, $guestToken);
        $count = $cart->items->sum('quantity');

        return [
            'status' => 'executed',
            'reply' => $isBangla
                ? "আপনার কার্টে {$count}টি পণ্য রয়েছে, মোট ৳".number_format((float) $cart->grand_total, 0).'।'
                : "You have {$count} item(s) in your cart totaling ৳".number_format((float) $cart->grand_total, 0).'.',
            'data' => ['cart' => (new CartResource($cart))->resolve()],
        ];
    }

    private function handleApplyCoupon(array $params, ?User $user, ?string $guestToken, bool $isBangla): array
    {
        $code = (string) ($params['coupon_code'] ?? '');
        if (! $code) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla ? 'কুপন কোডটি বলুন।' : 'Please provide the coupon code.',
                'data' => [],
            ];
        }

        $cart = $this->cartService->resolveCart($user, $guestToken);
        $updated = $this->cartService->applyCoupon($cart, $code, $user);

        return [
            'status' => 'executed',
            'reply' => $isBangla ? 'কুপন প্রয়োগ করা হয়েছে।' : "Coupon {$code} applied to your cart.",
            'data' => ['cart' => (new CartResource($updated))->resolve()],
        ];
    }

    private function handleOrderStatus(AiConversation $conversation, ?User $user, array $state, bool $isBangla): array
    {
        if (! $user) {
            return [
                'status' => 'denied',
                'reply' => $isBangla ? 'অর্ডার দেখতে অনুগ্রহ করে লগইন করুন।' : 'Please sign in to check your order status.',
                'data' => [],
            ];
        }

        $order = $this->contextResolver->resolveOrder($conversation, $user);
        if (! $order) {
            return [
                'status' => 'executed',
                'reply' => $isBangla ? 'আপনার কোনো অর্ডার পাওয়া যায়নি।' : 'You do not have any orders yet.',
                'data' => [],
            ];
        }

        return [
            'status' => 'executed',
            'reply' => $isBangla
                ? "আপনার অর্ডার {$order->order_number} এর বর্তমান অবস্থা: {$order->status}।"
                : "Your order {$order->order_number} is currently {$order->status} (payment: {$order->payment_status}).",
            'data' => ['order_number' => $order->order_number, 'status' => $order->status],
            'new_state' => ['last_order_id' => $order->id],
        ];
    }

    private function handleOrderHistory(?User $user, array $state, bool $isBangla): array
    {
        if (! $user) {
            return [
                'status' => 'denied',
                'reply' => $isBangla ? 'অর্ডার ইতিহাস দেখতে লগইন করুন।' : 'Please sign in to view your order history.',
                'data' => [],
            ];
        }

        $orders = $this->orderService->listForUser($user, 5);
        $count = $orders->total();

        return [
            'status' => 'executed',
            'reply' => $isBangla ? "আপনার মোট {$count}টি অর্ডার রয়েছে।" : "You have {$count} order(s) in your history.",
            'data' => ['orders' => $orders->items()],
        ];
    }

    private function handleCancelOrderConfirmation(
        AiConversation $conversation,
        ?User $user,
        ?string $guestToken,
        bool $isBangla,
    ): array {
        if (! $user) {
            return [
                'status' => 'denied',
                'reply' => $isBangla ? 'অর্ডার বাতিল করতে লগইন করুন।' : 'Please sign in to cancel an order.',
                'data' => [],
            ];
        }

        $order = $this->contextResolver->resolveOrder($conversation, $user);
        if (! $order || ! in_array($order->status, ['pending', 'confirmed'], true)) {
            return [
                'status' => 'denied',
                'reply' => $isBangla ? 'বাতিল করার মতো কোনো সক্রিয় অর্ডার পাওয়া যায়নি।' : 'No cancellable order was found.',
                'data' => [],
            ];
        }

        $confirmation = $this->confirmationService->create(
            $conversation,
            $user,
            $guestToken,
            'cancel_order',
            ['order_id' => $order->id, 'order_number' => $order->order_number],
        );

        return [
            'status' => 'confirmation_required',
            'reply' => $isBangla
                ? "আপনি কি নিশ্চিত যে অর্ডার {$order->order_number} বাতিল করতে চান?"
                : "Please confirm: do you want to cancel order {$order->order_number}?",
            'confirmation' => [
                'token' => $confirmation->token,
                'intent' => 'cancel_order',
                'expires_at' => $confirmation->expires_at->toIso8601String(),
                'summary' => "Cancel order {$order->order_number}",
            ],
            'data' => [],
        ];
    }

    private function pickDynamicReply(array $validatedIntent, bool $isBangla): string
    {
        $llmReply = trim((string) ($validatedIntent['response_text'] ?? ''));
        if ($llmReply === '') {
            return '';
        }

        $llmReplyIsBangla = preg_match('/[\x{0980}-\x{09FF}]/u', $llmReply) === 1;
        if (! $isBangla && $llmReplyIsBangla) {
            return '';
        }

        return $llmReply;
    }

    private function handleGeneralQuestion(array $validatedIntent, array $params, bool $isBangla): array
    {
        if (! empty($validatedIntent['response_text'])) {
            return [
                'status' => 'executed',
                'reply' => $validatedIntent['response_text'],
                'data' => [],
            ];
        }

        if (($params['topic'] ?? null) === 'coupon') {
            return [
                'status' => 'executed',
                'reply' => $isBangla
                    ? 'দুঃখিত, আমি কোনো কুপন কোড প্রদান করি না। তবে আপনার কাছে কোনো কুপন কোড থাকলে তা কার্টে বা চেকআউটে ব্যবহার করতে পারবেন।'
                    : 'Sorry, I do not provide coupon codes. However, if you already have a valid coupon code, you can apply it in your cart or at checkout.',
                'data' => [],
            ];
        }

        if (($params['topic'] ?? null) === 'shipping') {
            $methods = ShippingMethod::query()->active()->get(['name', 'charge', 'estimated_days']);
            if ($methods->isNotEmpty()) {
                $summary = $methods->map(fn ($m) => "{$m->name}: ৳".number_format((float) $m->charge, 0)." ({$m->estimated_days})")->implode(', ');

                return [
                    'status' => 'executed',
                    'reply' => $isBangla
                        ? "আমাদের ডেলিভারি চার্জ ও সময়: {$summary}।"
                        : "Our available shipping options: {$summary}.",
                    'data' => [],
                ];
            }
        }

        $reply = $isBangla
            ? 'আমি আপনার শপিং অ্যাসিস্ট্যান্ট! আপনি যেকোনো প্রোডাক্ট খুঁজতে, দাম ও ফিচার জানতে, অর্ডার করতে বা ডেলিভারি ও পেমেন্ট সম্পর্কে যেকোনো প্রশ্ন করতে পারেন।'
            : "I'm here to help you shop! Feel free to ask me about any products, prices, delivery charges, payment methods, or your orders.";

        return [
            'status' => 'executed',
            'reply' => $reply,
            'data' => [],
        ];
    }

    private function handleSelectPaymentMethod(array $params, array $state, bool $isBangla): array
    {
        $method = (string) ($params['payment_method'] ?? 'cod');
        if (! in_array($method, ['cod', 'sslcommerz', 'bkash'], true)) {
            $method = 'cod';
        }

        $draft = array_merge($state['checkout_draft'] ?? [], ['payment_method' => $method]);

        return [
            'status' => 'executed',
            'reply' => $isBangla
                ? "পেমেন্ট মেথড {$method} সেট করা হয়েছে। " . $this->promptNextMissingField($draft, true)
                : "Payment method set to {$method}. " . $this->promptNextMissingField($draft, false),
            'data' => [
                'payment_method' => $method,
                'checkout_fields' => $draft,
            ],
            'new_state' => [
                'checkout_payment_method' => $method,
                'checkout_draft' => $draft,
            ],
        ];
    }

    private function handleStartCheckout(
        AiConversation $conversation,
        array $params,
        ?User $user,
        ?string $guestToken,
        array $state,
        bool $isBangla,
    ): array {
        $cart = $this->cartService->resolveCart($user, $guestToken);

        $hasExplicitTarget = ! empty($params['query']) || (! empty($params['reference']) && $params['reference'] !== 'current');
        if ($cart->items->isEmpty() || $hasExplicitTarget) {
            $product = $this->resolveTargetProduct($conversation, $params);
            if ($product) {
                $alreadyInCart = $cart->items->contains(fn ($item) => (int) $item->product_id === (int) $product->id);
                if (! $alreadyInCart) {
                    $qty = max(1, min(20, (int) ($params['quantity'] ?? 1)));
                    $cart = $this->cartService->addItem($user, $guestToken, $product->id, $this->resolveDefaultVariantId($product), $qty);
                }
            }
        }

        if ($cart->items->isEmpty()) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla
                    ? 'আপনার কার্ট খালি। আগে স্টোর থেকে একটি প্রোডাক্ট পছন্দ করুন।'
                    : 'Your cart is empty. Please pick a product from the store first.',
                'data' => [],
            ];
        }

        $draft = $this->buildInitialDraft($user, $state);
        $itemsText = $cart->items->map(fn ($i) => "{$i->product->name} × {$i->quantity}")->implode(', ');
        $nextField = $this->getNextMissingField($draft);
        $nextPrompt = $this->promptNextMissingField($draft, $isBangla);

        $templateReply = $isBangla
            ? "প্রিয় কাস্টমার ❤️\nঅর্ডার করতে চাইলে নিচের তথ্য দিন (একসাথে বা একে একে):\n• প্রোডাক্ট : {$itemsText} (মোট ৳".number_format((float) $cart->grand_total, 0).")\n• নাম :\n• মোবাইল নাম্বার :\n• ঠিকানা (বাসা, এলাকা, শহর) :\n\nউদাহরণ (একসাথে দিতে চাইলে):\nName: Nion, Phone: 01761115624, Address: Mirpur 10, Dhaka\nঅথবা: নাম: নয়ন, মোবাইল: 01761115624, ঠিকানা: মিরপুর ১০, ঢাকা\n\n{$nextPrompt}"
            : "Dear Customer ❤️\nTo complete your order ({$itemsText} · ৳".number_format((float) $cart->grand_total, 0)."), please provide:\n• Name:\n• Mobile Number:\n• Address (Street, Area, City):\n\nExample (all in one message):\nName: Nion, Phone: 01761115624, Address: Mirpur 10, Dhaka\n\n{$nextPrompt}";

        return [
            'status' => 'executed',
            'reply' => $templateReply,
            'data' => [
                'navigate_to' => '/checkout',
                'checkout_url' => '/checkout',
                'checkout_fields' => $draft,
                'cart_items' => $itemsText,
            ],
            'new_state' => [
                'checkout_draft' => $draft,
                'awaiting_checkout_field' => $nextField,
            ],
        ];
    }

    private function handleProvideCheckoutInfo(
        array $params,
        ?User $user,
        ?string $guestToken,
        array $state,
        bool $isBangla,
    ): array {
        $draft = $this->buildInitialDraft($user, $state);

        foreach (['customer_name', 'customer_phone', 'customer_email', 'address_line_1', 'city', 'payment_method'] as $field) {
            if (! empty($params[$field])) {
                $draft[$field] = trim((string) $params[$field]);
            }
        }

        if (empty($draft['city']) && ! empty($draft['address_line_1'])) {
            if (preg_match('/\b(dhaka|chattogram|chittagong|sylhet|rajshahi|khulna|barishal|rangpur|mymensingh)\b/i', $draft['address_line_1'], $cm)) {
                $draft['city'] = ucfirst(strtolower($cm[1]));
            }
        }

        $nextField = $this->getNextMissingField($draft);
        $nextPrompt = $this->promptNextMissingField($draft, $isBangla);
        $readyToConfirm = $nextField === null;

        return [
            'status' => 'executed',
            'reply' => $isBangla
                ? "তথ্য সেট করা হয়েছে। {$nextPrompt}"
                : "Updated your details. {$nextPrompt}",
            'data' => [
                'navigate_to' => '/checkout',
                'checkout_url' => '/checkout',
                'checkout_fields' => $draft,
                'ready_to_confirm' => $readyToConfirm,
            ],
            'new_state' => [
                'checkout_draft' => $draft,
                'awaiting_checkout_field' => $nextField,
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    private function buildInitialDraft(?User $user, array $state): array
    {
        $draft = $state['checkout_draft'] ?? [];

        if ($user) {
            $draft['customer_name'] ??= $user->name;
            $draft['customer_email'] ??= $user->email;
            if ($user->phone) {
                $draft['customer_phone'] ??= $user->phone;
            }

            $addr = $user->addresses()->orderByDesc('is_default_shipping')->first();
            if ($addr) {
                $draft['customer_phone'] ??= $addr->phone;
                $draft['address_line_1'] ??= $addr->address_line_1;
                $draft['city'] ??= $addr->city;
            }
        }

        $draft['payment_method'] ??= ($state['checkout_payment_method'] ?? 'cod');

        return array_filter($draft, fn ($v) => $v !== null && $v !== '');
    }

    /**
     * @param  array<string, string>  $draft
     */
    private function getNextMissingField(array $draft): ?string
    {
        foreach (['customer_name', 'customer_phone', 'address_line_1', 'city'] as $field) {
            if (empty($draft[$field])) {
                return $field;
            }
        }

        return null;
    }

    /**
     * @param  array<string, string>  $draft
     */
    private function promptNextMissingField(array $draft, bool $isBangla): string
    {
        if (empty($draft['customer_name'])) {
            return $isBangla ? 'দয়া করে আপনার পুরো নাম বলুন (যেমন: নাম: ... )।' : 'Please tell me your full name.';
        }
        if (empty($draft['customer_phone'])) {
            return $isBangla ? 'আপনার মোবাইল নম্বরটি দিন (যেমন: 017XXXXXXXX)।' : 'Please provide your mobile number.';
        }
        if (empty($draft['address_line_1'])) {
            return $isBangla ? 'আপনার বাসা/রাস্তার ঠিকানা বলুন।' : 'Please provide your street address.';
        }
        if (empty($draft['city'])) {
            return $isBangla ? 'আপনার শহরের নাম বলুন (যেমন: Dhaka)।' : 'Please tell me your city (e.g. Dhaka).';
        }

        return $isBangla
            ? 'সব তথ্য পূরণ হয়েছে! এখন অর্ডার সম্পন্ন করতে বলুন "অর্ডার কনফার্ম করো"।'
            : 'All details are filled! Say "Confirm order" to complete your purchase.';
    }

    private function handleSelectAddress(?User $user, array $state, bool $isBangla): array
    {
        if (! $user) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla
                    ? 'ঠিকানা সেট করতে চেকআউট পেজে যান অথবা লগইন করুন।'
                    : 'Please sign in or enter your delivery address on the checkout page.',
                'data' => ['checkout_url' => '/checkout'],
            ];
        }

        $address = $user->addresses()->orderByDesc('is_default_shipping')->first();
        if (! $address) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla
                    ? 'আপনার কোনো সেভ করা ঠিকানা নেই। অনুগ্রহ করে চেকআউট পেজে ঠিকানা দিন।'
                    : 'No saved address found. Please enter your address on the checkout page.',
                'data' => ['checkout_url' => '/checkout'],
            ];
        }

        return [
            'status' => 'executed',
            'reply' => $isBangla
                ? "ডেলিভারি ঠিকানা সিলেক্ট করা হয়েছে: {$address->address_line_1}, {$address->city}।"
                : "Selected delivery address: {$address->address_line_1}, {$address->city}.",
            'data' => ['address_id' => $address->id],
            'new_state' => ['checkout_address_id' => $address->id],
        ];
    }

    private function handleCheckoutOrPlaceOrder(
        AiConversation $conversation,
        array $params,
        ?User $user,
        ?string $guestToken,
        array $state,
        bool $isBangla,
    ): array {
        $cart = $this->cartService->resolveCart($user, $guestToken);

        $hasExplicitTarget = ! empty($params['query']) || (! empty($params['reference']) && $params['reference'] !== 'current');
        if ($cart->items->isEmpty() || $hasExplicitTarget) {
            $product = $this->resolveTargetProduct($conversation, $params);
            if ($product) {
                $alreadyInCart = $cart->items->contains(fn ($item) => (int) $item->product_id === (int) $product->id);
                if (! $alreadyInCart) {
                    $qty = max(1, min(20, (int) ($params['quantity'] ?? 1)));
                    $cart = $this->cartService->addItem($user, $guestToken, $product->id, $this->resolveDefaultVariantId($product), $qty);
                }
            }
        }

        if ($cart->items->isEmpty()) {
            return [
                'status' => 'clarification_required',
                'reply' => $isBangla
                    ? 'আপনার কার্ট খালি। আগে কোনো একটি পণ্য কার্টে যোগ করুন।'
                    : 'Your cart is empty. Please add a product before checking out.',
                'data' => [],
            ];
        }

        $draft = $this->buildInitialDraft($user, $state);
        foreach (['customer_name', 'customer_phone', 'customer_email', 'address_line_1', 'city', 'payment_method'] as $field) {
            if (! empty($params[$field])) {
                $draft[$field] = trim((string) $params[$field]);
            }
        }

        if (empty($draft['city']) && ! empty($draft['address_line_1'])) {
            if (preg_match('/\b(dhaka|chattogram|chittagong|sylhet|rajshahi|khulna|barishal|rangpur|mymensingh)\b/i', $draft['address_line_1'], $cm)) {
                $draft['city'] = ucfirst(strtolower($cm[1]));
            }
        }

        $missing = empty($draft['customer_name']) || empty($draft['customer_phone']) || empty($draft['address_line_1']) || empty($draft['city']);
        if ($missing) {
            return [
                'status' => 'clarification_required',
                'reply' => $this->promptNextMissingField($draft, $isBangla),
                'data' => [
                    'navigate_to' => '/checkout',
                    'checkout_url' => '/checkout',
                    'checkout_fields' => $draft,
                ],
                'new_state' => ['checkout_draft' => $draft],
            ];
        }

        $paymentMethod = (string) ($draft['payment_method'] ?? 'cod');
        if (! in_array($paymentMethod, ['cod', 'sslcommerz', 'bkash'], true)) {
            $paymentMethod = 'cod';
        }

        $shippingMethod = ShippingMethod::query()->active()->first();

        $checkoutPayload = [
            'idempotency_key' => 'voice-'.$conversation->id.'-'.now()->timestamp.'-'.substr(md5((string) $cart->id), 0, 6),
            'customer_name' => $draft['customer_name'],
            'customer_email' => $draft['customer_email'] ?? null,
            'customer_phone' => $draft['customer_phone'],
            'payment_method' => $paymentMethod,
            'shipping_method_id' => $shippingMethod?->id,
            'notes' => 'Placed via VoxCart Voice AI',
            'shipping_address' => [
                'recipient_name' => $draft['customer_name'],
                'phone' => $draft['customer_phone'],
                'address_line_1' => $draft['address_line_1'],
                'area' => $draft['area'] ?? null,
                'district' => $draft['thana'] ?? null,
                'city' => $draft['city'],
                'country' => 'Bangladesh',
            ],
        ];

        $order = $this->checkoutService->placeOrder($user, $guestToken, $checkoutPayload);
        $itemsSummary = $order->items->map(fn ($i) => "{$i->product_name} × {$i->quantity}")->implode(', ');
        $totalFormatted = number_format((float) $order->grand_total, 0);

        $reply = $isBangla
            ? "✅ অর্ডার কনফার্ম হয়েছে!\n• অর্ডার নং: {$order->order_number}\n• প্রোডাক্ট: {$itemsSummary}\n• নাম: {$order->customer_name}\n• মোবাইল: {$order->customer_phone}\n• ঠিকানা: {$draft['address_line_1']}, {$draft['city']}\n• মোট মূল্য: ৳{$totalFormatted} ({$paymentMethod})"
            : "✅ Order confirmed!\n• Order #: {$order->order_number}\n• Items: {$itemsSummary}\n• Name: {$order->customer_name}\n• Phone: {$order->customer_phone}\n• Address: {$draft['address_line_1']}, {$draft['city']}\n• Total: ৳{$totalFormatted} ({$paymentMethod})";

        return [
            'status' => 'executed',
            'reply' => $reply,
            'data' => [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $order->status,
                'order_url' => '/products',
                'navigate_to' => '/products',
                'clear_checkout_draft' => true,
            ],
            'new_state' => [
                'checkout_draft' => [],
                'awaiting_checkout_field' => null,
                'last_order_id' => $order->id,
            ],
        ];
    }
}
