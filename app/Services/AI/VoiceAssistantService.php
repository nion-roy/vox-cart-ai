<?php

namespace App\Services\AI;

use App\Models\AiActionConfirmation;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\Product;
use App\Models\User;
use App\Services\AI\Contracts\AiProviderInterface;

class VoiceAssistantService
{
    public function __construct(
        private readonly AiProviderInterface $provider,
        private readonly IntentValidator $validator,
        private readonly ActionDispatcher $dispatcher,
        private readonly ConfirmationService $confirmationService,
        private readonly AiMemoryService $memoryService,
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

        AiMessage::query()->create([
            'ai_conversation_id' => $conversation->id,
            'role' => 'user',
            'content' => $message,
            'language' => $language,
        ]);

        $state = $conversation->context_state ?? [];
        $awaitingField = $state['awaiting_checkout_field'] ?? null;
        $draft = is_array($state['checkout_draft'] ?? null) ? $state['checkout_draft'] : [];
        $draftReady = ! empty($draft['customer_name'])
            && ! empty($draft['customer_phone'])
            && ! empty($draft['address_line_1'])
            && ! empty($draft['city']);

        $lowerMsg = mb_strtolower(trim($message));
        $isQuickConfirm = preg_match('/^(confirm|confirm order|place order|yes|ok|okay|done|sure|proceed|হ্যাঁ|জি|ঠিক আছে|কনফার্ম|অর্ডার করো|অর্ডার করুন|কনফার্ম করো)$/iu', $lowerMsg) === 1;

        $isControlCommand = preg_match('/\b(show|search|find|cancel|confirm order|place order|checkout|remove|view cart|new chat)\b/iu', $lowerMsg) === 1
            || str_contains($lowerMsg, 'দেখাও')
            || str_contains($lowerMsg, 'খুঁজ')
            || str_contains($lowerMsg, 'কনফার্ম')
            || str_contains($lowerMsg, 'চেকআউট')
            || str_contains($lowerMsg, 'বাতিল');

        if ($isQuickConfirm && ! $draftReady) {
            $pendingConfirmation = AiActionConfirmation::query()
                ->where('ai_conversation_id', $conversation->id)
                ->whereNull('confirmed_at')
                ->where('expires_at', '>', now())
                ->latest('id')
                ->first();

            if ($pendingConfirmation) {
                $execution = $this->confirmAction($user, $guestToken, $pendingConfirmation->token);

                $assistantMsg = AiMessage::query()->create([
                    'ai_conversation_id' => $conversation->id,
                    'role' => 'assistant',
                    'content' => $execution['reply'],
                    'language' => $language,
                    'intent' => $pendingConfirmation->intent,
                    'structured_payload' => [
                        'status' => $execution['status'],
                        'data' => $execution['data'] ?? [],
                    ],
                ]);

                return [
                    'conversation_id' => $conversation->id,
                    'message_id' => $assistantMsg->id,
                    'intent' => $pendingConfirmation->intent,
                    'language' => $language,
                    'status' => $execution['status'],
                    'reply' => $execution['reply'],
                    'confirmation' => null,
                    'data' => $execution['data'] ?? [],
                ];
            }
        }

        if ($draftReady && $isQuickConfirm) {
            $validated = $this->validator->validate([
                'intent' => 'place_order',
                'parameters' => [],
                'language' => $language,
                'confidence' => 0.99,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ]);
        } elseif (is_string($awaitingField) && $awaitingField !== '' && ! $isControlCommand) {
            $extracted = method_exists($this->provider, 'extractCheckoutFieldsFromText')
                ? $this->provider->extractCheckoutFieldsFromText($message)
                : [];

            if ($extracted !== []) {
                if ($awaitingField === 'address_line_1' && empty($extracted['address_line_1'])) {
                    $extracted['address_line_1'] = trim($message);
                }
                $parameters = $extracted;
            } else {
                $parameters = [
                    $awaitingField => trim($message),
                ];
            }

            $validated = $this->validator->validate([
                'intent' => 'provide_checkout_info',
                'parameters' => $parameters,
                'language' => $language,
                'confidence' => 0.98,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ]);
        } else {
            $recent = $conversation->messages()
                ->latest('id')
                ->limit((int) config('ai.max_context_messages', 12))
                ->get()
                ->reverse()
                ->map(fn (AiMessage $m) => ['role' => $m->role, 'content' => $m->content])
                ->values()
                ->all();

            $contextForAi = $state;
            $memoryNotes = $this->memoryService->getRecentMemoryForConversation($conversation, 6);
            if ($memoryNotes !== []) {
                $contextForAi['memory_notes'] = $memoryNotes;
            }

            $rawIntent = $this->provider->extractIntent(
                $message,
                $language,
                $recent,
                $contextForAi,
            );

            $validated = $this->validator->validate($rawIntent);

            if (
                $validated['intent'] === 'search_products'
                && (
                    preg_match('/\b(purchase|i will buy|want to buy|buy this|order this|kinte chai|order korbo)\b/iu', $message) === 1
                    || str_contains($lowerMsg, 'কিনব')
                    || str_contains($lowerMsg, 'কিনতে চাই')
                    || str_contains($lowerMsg, 'অর্ডার করব')
                )
            ) {
                $validated['intent'] = 'start_checkout';
                $validated['parameters'] = ['reference' => $validated['parameters']['reference'] ?? 'current'];
            }
        }
        $execution = $this->dispatcher->dispatch($conversation, $validated, $user, $guestToken);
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

    /**
     * @return array<string, mixed>
     */
    public function confirmAction(?User $user, ?string $guestToken, string $token): array
    {
        $record = $this->confirmationService->verifyAndConsume($token, $user, $guestToken);

        return $this->dispatcher->executeConfirmed($record->intent, $record->payload, $user);
    }
}
