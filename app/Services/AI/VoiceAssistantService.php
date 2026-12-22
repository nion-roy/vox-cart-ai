<?php

namespace App\Services\AI;

use App\Models\AiActionConfirmation;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use App\Models\User;
use App\Services\AI\Contracts\AiProviderInterface;
use Illuminate\Support\Facades\Cache;

class VoiceAssistantService
{
    public function __construct(
        private readonly AiProviderInterface $provider,
        private readonly IntentValidator $validator,
        private readonly ActionDispatcher $dispatcher,
        private readonly ConfirmationService $confirmationService,
        private readonly AiMemoryService $memoryService,
        private readonly VoiceSecurityGuard $securityGuard,
        private readonly KnowledgeRepository $knowledgeRepository,
    ) {}

    public function resolveConversation(?User $user, ?string $guestToken, string $language = 'en-US'): AiConversation
    {
        $query = AiConversation::query();

        if ($user) {
            $conversation = $query->where('user_id', $user->id)->latest('id')->first();
            if (! $conversation) {
                $conversation = AiConversation::query()->create([
                    'user_id' => $user->id,
                    'language' => $language,
                    'context_state' => [],
                ]);
            }

            return $conversation;
        }

        return AiConversation::query()->firstOrCreate(
            ['guest_token' => $guestToken ?: 'anonymous', 'user_id' => null],
            ['language' => $language, 'context_state' => []]
        );
    }

    /**
     * Process an incoming voice/text message through the secure AI pipeline.
     *
     * @return array<string, mixed>
     */
    public function handleMessage(
        ?User $user,
        ?string $guestToken,
        string $message,
        string $language = 'en-US',
        ?string $pagePath = null,
    ): array {
        if (method_exists($this->provider, 'detectLanguageFromMessage')) {
            $language = $this->provider->detectLanguageFromMessage($message, $language);
        }

        $conversation = $this->resolveConversation($user, $guestToken, $language);

        $securityCheck = $this->securityGuard->inspectInput($message, $language, $user?->id);
        if ($securityCheck['blocked']) {
            $blockedReply = (string) $securityCheck['reply'];
            $assistantMsg = AiMessage::query()->create([
                'ai_conversation_id' => $conversation->id,
                'role' => 'assistant',
                'content' => $blockedReply,
                'language' => $language,
                'intent' => 'clarify_request',
                'structured_payload' => [
                    'status' => 'blocked',
                    'reason' => $securityCheck['reason'],
                ],
            ]);

            return [
                'conversation_id' => $conversation->id,
                'message_id' => $assistantMsg->id,
                'intent' => 'clarify_request',
                'language' => $language,
                'status' => 'blocked',
                'reply' => $blockedReply,
                'confirmation' => null,
                'data' => [],
            ];
        }

        $this->applyPageContext($conversation, $pagePath);

        $userMsg = AiMessage::query()->create([
            'ai_conversation_id' => $conversation->id,
            'role' => 'user',
            'content' => $message,
            'language' => $language,
        ]);

        $state = $conversation->context_state ?? [];
        $pendingConfirmation = $this->findActiveConfirmation($conversation);
        $recent = $this->buildRecentMessages($conversation, $userMsg->id);
        $contextForAi = $this->buildContextForAi($conversation, $state, $pendingConfirmation);

        $rawIntent = $this->provider->extractIntent(
            $message,
            $language,
            $recent,
            $contextForAi,
        );

        return $this->finalizeTurn(
            $conversation,
            $state,
            $rawIntent,
            $pendingConfirmation,
            $message,
            $recent,
            $user,
            $guestToken,
        );
    }

    /**
     * Direct 1-hop Audio-to-Tool pipeline: listens to audio directly with store & chat context,
     * validates transcript through VoiceSecurityGuard, executes the tool, and synthesizes a human reply.
     *
     * @return array<string, mixed>
     */
    public function handleAudioMessage(
        ?User $user,
        ?string $guestToken,
        string $audioBytes,
        string $mimeType,
        string $language = 'bn-BD',
        ?string $pagePath = null,
        ?string $liveTranscript = null,
    ): array {
        if ($audioBytes === '') {
            return [
                'conversation_id' => null,
                'message_id' => null,
                'intent' => 'clarify_request',
                'language' => $language,
                'status' => 'clarification_required',
                'transcript' => '',
                'reply' => str_starts_with($language, 'bn')
                    ? 'ভয়েস পাওয়া যায়নি, অনুগ্রহ করে আবার বলুন।'
                    : 'No audio received, please try speaking again.',
                'confirmation' => null,
                'data' => [],
            ];
        }

        if (! method_exists($this->provider, 'extractIntentFromAudio')) {
            $text = $this->transcribeAudio($audioBytes, $mimeType, $language);
            if ($text === '') {
                return [
                    'conversation_id' => null,
                    'message_id' => null,
                    'intent' => 'clarify_request',
                    'language' => $language,
                    'status' => 'clarification_required',
                    'transcript' => '',
                    'reply' => str_starts_with($language, 'bn')
                        ? 'আপনার কথা স্পষ্ট বোঝা যায়নি, অনুগ্রহ করে আবার বলুন।'
                        : 'Could not hear clearly, please try speaking again.',
                    'confirmation' => null,
                    'data' => [],
                ];
            }

            $res = $this->handleMessage($user, $guestToken, $text, $language, $pagePath);
            $res['transcript'] = $text;

            return $res;
        }

        $conversation = $this->resolveConversation($user, $guestToken, $language);
        $this->applyPageContext($conversation, $pagePath);

        $state = $conversation->context_state ?? [];
        $pendingConfirmation = $this->findActiveConfirmation($conversation);
        $recent = $this->buildRecentMessages($conversation);
        $contextForAi = $this->buildContextForAi($conversation, $state, $pendingConfirmation);

        $rawIntent = $this->provider->extractIntentFromAudio(
            $audioBytes,
            $mimeType,
            $language,
            $recent,
            $contextForAi,
            $liveTranscript,
        );

        $transcript = trim((string) ($rawIntent['transcript'] ?? ''));
        $detectedLang = (string) ($rawIntent['language'] ?? $language);

        if ($transcript !== '') {
            $securityCheck = $this->securityGuard->inspectInput($transcript, $detectedLang, $user?->id);
            if ($securityCheck['blocked']) {
                $blockedReply = (string) $securityCheck['reply'];
                $assistantMsg = AiMessage::query()->create([
                    'ai_conversation_id' => $conversation->id,
                    'role' => 'assistant',
                    'content' => $blockedReply,
                    'language' => $detectedLang,
                    'intent' => 'clarify_request',
                    'structured_payload' => [
                        'status' => 'blocked',
                        'reason' => $securityCheck['reason'],
                    ],
                ]);

                return [
                    'conversation_id' => $conversation->id,
                    'message_id' => $assistantMsg->id,
                    'intent' => 'clarify_request',
                    'language' => $detectedLang,
                    'status' => 'blocked',
                    'transcript' => $transcript,
                    'reply' => $blockedReply,
                    'confirmation' => null,
                    'data' => [],
                ];
            }
        }

        $displayMessage = $transcript !== '' ? $transcript : (str_starts_with($detectedLang, 'bn') ? 'ভয়েস মেসেজ' : 'Voice message');

        AiMessage::query()->create([
            'ai_conversation_id' => $conversation->id,
            'role' => 'user',
            'content' => $displayMessage,
            'language' => $detectedLang,
        ]);

        $result = $this->finalizeTurn(
            $conversation,
            $state,
            $rawIntent,
            $pendingConfirmation,
            $displayMessage,
            $recent,
            $user,
            $guestToken,
        );
        $result['transcript'] = $transcript;

        return $result;
    }

    private function applyPageContext(AiConversation $conversation, ?string $pagePath): void
    {
        if ($pagePath && preg_match('#^/products/([^/?\#]+)#', $pagePath, $pathMatch) === 1) {
            $viewedProduct = Product::query()
                ->select(['id'])
                ->active()
                ->where('slug', $pathMatch[1])
                ->first();

            if ($viewedProduct) {
                $existingState = $conversation->context_state ?? [];
                $existingState['last_focused_product_id'] = $viewedProduct->id;
                $conversation->forceFill(['context_state' => $existingState])->save();
            }
        }
    }

    private function findActiveConfirmation(AiConversation $conversation): ?AiActionConfirmation
    {
        return AiActionConfirmation::query()
            ->where('ai_conversation_id', $conversation->id)
            ->whereNull('confirmed_at')
            ->where('expires_at', '>', now())
            ->latest('id')
            ->first();
    }

    /**
     * @return array<int, array<string, string>>
     */
    private function buildRecentMessages(AiConversation $conversation, ?int $excludeMessageId = null): array
    {
        return $conversation->messages()
            ->when($excludeMessageId !== null, fn ($q) => $q->where('id', '!=', $excludeMessageId))
            ->latest('id')
            ->limit((int) config('ai.max_context_messages', 12))
            ->get(['id', 'role', 'content', 'intent', 'structured_payload'])
            ->reverse()
            ->map(function (AiMessage $m): array {
                $text = trim((string) $m->content);
                if ($m->role === 'assistant') {
                    $notes = [];
                    if (! empty($m->intent)) {
                        $notes[] = "intent={$m->intent}";
                    }
                    $shownProducts = $m->structured_payload['data']['products'] ?? [];
                    if (is_array($shownProducts) && $shownProducts !== []) {
                        $productList = collect($shownProducts)
                            ->take(6)
                            ->map(fn ($p) => ($p['name'] ?? 'Product').' (৳'.number_format((float) ($p['effective_price'] ?? $p['price'] ?? 0), 0).')')
                            ->implode(', ');
                        if ($productList !== '') {
                            $notes[] = "shown_products=[{$productList}]";
                        }
                    }
                    if ($notes !== []) {
                        $text = trim($text.' ['.implode('; ', $notes).']');
                    }
                }

                return ['role' => $m->role, 'content' => $text];
            })
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $state
     * @return array<string, mixed>
     */
    private function buildContextForAi(
        AiConversation $conversation,
        array $state,
        ?AiActionConfirmation $pendingConfirmation,
    ): array {
        $contextForAi = $state;
        if ($pendingConfirmation) {
            $contextForAi['pending_confirmation'] = [
                'intent' => $pendingConfirmation->intent,
                'expires_at' => $pendingConfirmation->expires_at->toIso8601String(),
            ];
        }

        $contextForAi['store_catalog'] = Cache::remember('ai.store_catalog_context.v2', 300, fn () => [
            'store' => [
                'name' => config('app.name', 'VoxCart AI'),
                'currency' => config('voxcart.currency', 'BDT'),
                'currency_symbol' => config('voxcart.currency_symbol', '৳'),
                'support_phone' => config('voxcart.support_phone'),
                'support_whatsapp' => config('voxcart.support_whatsapp'),
                'support_messenger' => config('voxcart.support_messenger'),
            ],
            'categories' => Category::query()->active()->select(['slug', 'name'])->orderBy('sort_order')->get()->toArray(),
            'brands' => Brand::query()->active()->select(['slug', 'name'])->orderBy('name')->get()->toArray(),
            'products_catalog' => Product::query()
                ->active()
                ->select(['id', 'category_id', 'brand_id', 'name', 'price', 'sale_price', 'is_featured'])
                ->with([
                    'category:id,name',
                    'brand:id,name',
                    'inventories:id,product_id,quantity,reserved_quantity',
                ])
                ->orderByDesc('is_featured')
                ->orderByDesc('sales_count')
                ->limit(20)
                ->get()
                ->map(fn (Product $p) => [
                    'name' => $p->name,
                    'category' => $p->category?->name,
                    'brand' => $p->brand?->name,
                    'price' => (float) $p->effective_price,
                    'original_price' => (float) $p->price,
                    'in_stock' => $p->inventories->sum(fn ($inv) => max(0, (int) $inv->quantity - (int) $inv->reserved_quantity)) > 0,
                ])
                ->all(),
            'shipping_zones' => ShippingZone::query()
                ->where('is_active', true)
                ->get(['name', 'cities'])
                ->toArray(),
            'shipping_methods' => ShippingMethod::query()
                ->active()
                ->get(['name', 'charge', 'estimated_days'])
                ->map(fn ($m) => [
                    'name' => $m->name,
                    'charge' => (float) $m->charge,
                    'estimated_days' => $m->estimated_days,
                ])->all(),
            'payment_methods' => ['Cash on Delivery (COD)', 'bKash', 'SSLCommerz'],
            'pages' => [
                'Home' => '/',
                'Shop / Products' => '/products',
                'Cart' => '/cart',
                'Checkout' => '/checkout',
                'My Orders' => '/orders',
                'About Us' => '/about',
                'Contact Us' => '/contact',
                'Blog' => '/blog',
            ],
        ]);
        $contextForAi['store_knowledge'] = $this->knowledgeRepository->getBusinessKnowledge();
        $memoryNotes = $this->memoryService->getRecentMemoryForConversation($conversation, 6);
        if ($memoryNotes !== []) {
            $contextForAi['memory_notes'] = $memoryNotes;
        }

        $contextProductIds = array_values(array_unique(array_filter(array_merge(
            is_array($state['last_product_ids'] ?? null) ? $state['last_product_ids'] : [],
            ! empty($state['last_focused_product_id']) ? [(int) $state['last_focused_product_id']] : []
        ))));
        if ($contextProductIds !== []) {
            $contextForAi['suggested_products'] = Product::query()
                ->select(['id', 'name', 'slug', 'price', 'sale_price', 'short_description', 'specifications'])
                ->with('variants:id,product_id,name,price,sale_price')
                ->whereIn('id', array_slice($contextProductIds, 0, 6))
                ->get()
                ->map(fn (Product $p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'price' => (float) $p->effective_price,
                    'short_description' => $p->short_description,
                    'specifications' => $p->specifications,
                    'variants' => $p->variants->map(fn ($v) => [
                        'name' => $v->name,
                        'price' => (float) $v->effective_price,
                    ])->values()->all(),
                ])
                ->values()
                ->all();
        }

        return $contextForAi;
    }

    /**
     * @param  array<string, mixed>  $state
     * @param  array<string, mixed>  $rawIntent
     * @param  array<int, array<string, string>>  $recent
     * @return array<string, mixed>
     */
    private function finalizeTurn(
        AiConversation $conversation,
        array $state,
        array $rawIntent,
        ?AiActionConfirmation $pendingConfirmation,
        string $message,
        array $recent,
        ?User $user,
        ?string $guestToken,
    ): array {
        $validated = $this->validator->validate($rawIntent);

        if ($pendingConfirmation && $validated['intent'] === $pendingConfirmation->intent) {
            $execution = $this->confirmAction($user, $guestToken, $pendingConfirmation->token);
        } else {
            $execution = $this->dispatcher->dispatch($conversation, $validated, $user, $guestToken);
        }

        if (
            ! empty($state['awaiting_checkout_field'])
            && in_array($validated['intent'], ['search_products', 'recommend_products', 'get_product_details', 'compare_products', 'ask_general_question', 'clarify_request'], true)
        ) {
            $updatedState = $conversation->context_state ?? [];
            unset($updatedState['awaiting_checkout_field']);
            $conversation->forceFill(['context_state' => $updatedState])->save();
        }

        $needsSynthesis = ! in_array($validated['intent'], ['ask_general_question'], true)
            && ! (
                ($execution['status'] ?? '') === 'executed'
                && trim((string) ($validated['response_text'] ?? '')) !== ''
                && in_array($validated['intent'], [
                    'add_to_cart',
                    'update_cart_quantity',
                    'remove_from_cart',
                    'select_payment_method',
                    'select_address',
                    'clarify_request',
                ], true)
            );

        if (method_exists($this->provider, 'synthesizeHumanReply') && $needsSynthesis) {
            $verifiedData = $this->compactVerifiedDataForReply($execution);
            $execution['reply'] = $this->provider->synthesizeHumanReply(
                $message,
                (string) $validated['language'],
                (string) $validated['intent'],
                $verifiedData,
                (string) ($execution['reply'] ?? ''),
                $recent,
            );
        } elseif (
            ! $needsSynthesis
            && ($execution['status'] ?? '') === 'executed'
            && trim((string) ($validated['response_text'] ?? '')) !== ''
            && $validated['intent'] !== 'ask_general_question'
        ) {
            $execution['reply'] = (string) $validated['response_text'];
        }

        $isBanglaReply = str_starts_with((string) $validated['language'], 'bn');
        $execution['reply'] = $this->securityGuard->sanitizeOutput((string) ($execution['reply'] ?? ''), $isBanglaReply);

        $this->memoryService->recordAction($conversation, $message, $validated, $execution);

        $assistantMsg = AiMessage::query()->create([
            'ai_conversation_id' => $conversation->id,
            'role' => 'assistant',
            'content' => $execution['reply'],
            'language' => $validated['language'],
            'intent' => $validated['intent'],
            'structured_payload' => [
                'status' => $execution['status'],
                'data' => $execution['data'] ?? [],
                'confirmation' => $execution['confirmation'] ?? null,
            ],
        ]);

        return [
            'conversation_id' => $conversation->id,
            'message_id' => $assistantMsg->id,
            'intent' => $validated['intent'],
            'language' => $validated['language'],
            'status' => $execution['status'],
            'reply' => $execution['reply'],
            'confirmation' => $execution['confirmation'] ?? null,
            'data' => $execution['data'] ?? [],
        ];
    }

    public function transcribeAudio(string $audioBytes, string $mimeType, string $languageHint = 'bn-BD'): string
    {
        if ($audioBytes === '' || ! method_exists($this->provider, 'transcribeAudio')) {
            return '';
        }

        return $this->provider->transcribeAudio($audioBytes, $mimeType, $languageHint);
    }

    /**
     * @return array<string, mixed>
     */
    public function confirmAction(?User $user, ?string $guestToken, string $token): array
    {
        $record = $this->confirmationService->verifyAndConsume($token, $user, $guestToken);

        return $this->dispatcher->executeConfirmed($record->intent, $record->payload, $user);
    }

    /**
     * Extract only safe, verified storefront data for grounded natural-language synthesis.
     *
     * @param  array<string, mixed>  $execution
     * @return array<string, mixed>
     */
    private function compactVerifiedDataForReply(array $execution): array
    {
        $data = is_array($execution['data'] ?? null) ? $execution['data'] : [];
        $compact = [
            'action_status' => $execution['status'] ?? 'executed',
            'action_summary' => $execution['reply'] ?? '',
        ];

        if (! empty($execution['confirmation']['summary'])) {
            $compact['confirmation_required'] = $execution['confirmation']['summary'];
        }

        if (! empty($data['products']) && is_array($data['products'])) {
            $compact['products'] = collect($data['products'])
                ->map(fn ($p) => array_filter([
                    'name' => $p['name'] ?? null,
                    'price' => $p['effective_price'] ?? $p['price'] ?? null,
                    'rating' => $p['rating_avg'] ?? null,
                    'in_stock' => $p['in_stock'] ?? null,
                    'brand' => $p['brand']['name'] ?? null,
                    'specifications' => $p['specifications'] ?? null,
                ], fn ($v) => $v !== null))
                ->values()
                ->all();
        }

        if (! empty($data['cart']['items']) && is_array($data['cart']['items'])) {
            $compact['cart'] = [
                'items_count' => $data['cart']['items_count'] ?? null,
                'subtotal' => $data['cart']['subtotal'] ?? null,
                'discount_amount' => $data['cart']['discount_amount'] ?? null,
                'grand_total' => $data['cart']['grand_total'] ?? null,
                'items' => collect($data['cart']['items'])->map(fn ($i) => array_filter([
                    'name' => $i['name'] ?? $i['product_name'] ?? $i['product']['name'] ?? null,
                    'variant' => $i['variant_name'] ?? null,
                    'unit_price' => $i['unit_price'] ?? null,
                    'quantity' => $i['quantity'] ?? 1,
                    'line_total' => $i['line_total'] ?? null,
                ], fn ($v) => $v !== null))->values()->all(),
            ];
        } elseif (isset($data['cart']) && is_array($data['cart'])) {
            $compact['cart'] = [
                'items_count' => $data['cart']['items_count'] ?? 0,
                'grand_total' => $data['cart']['grand_total'] ?? 0,
                'items' => [],
            ];
        }

        foreach (['products_total', 'has_more_products', 'view_all_url', 'ordered_product', 'cart_items', 'cart_total', 'checkout_fields', 'ready_to_confirm', 'payment_method', 'order_number', 'status', 'available_stock'] as $key) {
            if (array_key_exists($key, $data)) {
                $compact[$key] = $data[$key];
            }
        }

        return $compact;
    }
}
