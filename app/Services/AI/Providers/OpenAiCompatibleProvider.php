<?php

namespace App\Services\AI\Providers;

use App\Models\AiProviderLog;
use App\Models\Brand;
use App\Models\Category;
use App\Services\AI\Contracts\AiProviderInterface;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Throwable;

class OpenAiCompatibleProvider implements AiProviderInterface
{
    public function extractIntent(
        string $message,
        string $language,
        array $recentMessages = [],
        array $contextSummary = [],
    ): array {
        $apiKey = (string) config('ai.api_key');
        $model = (string) config('ai.model', 'gpt-4o-mini');
        $provider = (string) config('ai.default', 'openai');
        $promptVersion = (string) config('ai.prompt_version', 'v1.0.0');

        if (! $apiKey) {
            AiProviderLog::query()->create([
                'provider' => $provider,
                'model' => 'rule-fallback',
                'prompt_version' => $promptVersion,
                'latency_ms' => 1,
                'tokens_used' => 0,
                'status' => 'fallback',
                'error_message' => 'AI_API_KEY not configured; using deterministic bilingual parser.',
            ]);

            return $this->deterministicFallback($message, $language);
        }

        $start = microtime(true);
        $baseUrl = rtrim((string) (config('ai.base_url') ?: 'https://api.openai.com/v1'), '/');

        $systemPrompt = $this->buildSystemPrompt($language, $contextSummary);
        $messages = array_merge(
            [['role' => 'system', 'content' => $systemPrompt]],
            array_slice($recentMessages, -6),
            [['role' => 'user', 'content' => $message]]
        );

        try {
            $response = Http::withToken($apiKey)
                ->timeout((int) config('ai.timeout', 20))
                ->post("{$baseUrl}/chat/completions", [
                    'model' => $model,
                    'temperature' => (float) config('ai.temperature', 0.2),
                    'max_tokens' => (int) config('ai.max_tokens', 800),
                    'response_format' => ['type' => 'json_object'],
                    'messages' => $messages,
                ]);

            $latencyMs = (int) round((microtime(true) - $start) * 1000);
            $data = $response->json() ?? [];
            $content = $data['choices'][0]['message']['content'] ?? null;

            if (is_string($content)) {
                $cleaned = trim((string) preg_replace('/^```(?:json)?\s*|\s*```$/m', '', trim($content)));
                $decoded = json_decode($cleaned, true);
            } else {
                $decoded = null;
            }

            if (! $response->successful() || ! is_array($decoded)) {
                $apiError = $data['error']['message'] ?? ('HTTP '.$response->status());
                AiProviderLog::query()->create([
                    'provider' => $provider,
                    'model' => $model,
                    'prompt_version' => $promptVersion,
                    'latency_ms' => $latencyMs,
                    'tokens_used' => (int) ($data['usage']['total_tokens'] ?? 0),
                    'status' => 'error',
                    'error_message' => substr((string) $apiError, 0, 240),
                ]);

                return $this->deterministicFallback($message, $language);
            }

            AiProviderLog::query()->create([
                'provider' => $provider,
                'model' => $model,
                'prompt_version' => $promptVersion,
                'latency_ms' => $latencyMs,
                'tokens_used' => (int) ($data['usage']['total_tokens'] ?? 0),
                'status' => 'success',
            ]);

            return $decoded;
        } catch (Throwable $e) {
            AiProviderLog::query()->create([
                'provider' => $provider,
                'model' => $model,
                'prompt_version' => $promptVersion,
                'latency_ms' => (int) round((microtime(true) - $start) * 1000),
                'tokens_used' => 0,
                'status' => 'error',
                'error_message' => substr($e->getMessage(), 0, 240),
            ]);

            return $this->deterministicFallback($message, $language);
        }
    }

    /**
     * @param  array<string, mixed>  $contextSummary
     */
    protected function buildSystemPrompt(string $language, array $contextSummary): string
    {
        $contextJson = json_encode($contextSummary, JSON_UNESCAPED_UNICODE);

        return <<<PROMPT
You are VoxCart AI, a bilingual (Bangla & English) e-commerce shopping assistant.
Return ONLY valid JSON matching this schema:
{
  "intent": "search_products|get_product_details|show_product_images|compare_products|recommend_products|find_similar_products|add_to_cart|update_cart_quantity|remove_from_cart|view_cart|apply_coupon|start_checkout|select_address|select_payment_method|provide_checkout_info|place_order|get_order_status|get_order_history|get_refund_status|cancel_order|ask_general_question|clarify_request",
  "parameters": {
    "query": "string|null",
    "brand": "string|null",
    "category": "string|null",
    "max_price": "number|null",
    "min_price": "number|null",
    "sort": "relevance|price_asc|price_desc|rating|newest|popular|null",
    "reference": "first|second|third|cheapest|most_expensive|last|current|latest_order|null",
    "image_action": "show|main|next|prev|right|left|zoom_in|zoom_out|camera|null",
    "color": "string|null",
    "size": "string|null",
    "variant": "string|null",
    "quantity": "integer|null",
    "quantity_action": "set|increment|decrement|clear|null",
    "attribute_query": "string|null",
    "coupon_code": "string|null",
    "payment_method": "cod|sslcommerz|bkash|null",
    "customer_name": "string|null",
    "customer_phone": "string|null",
    "customer_email": "string|null",
    "address_line_1": "string|null",
    "city": "string|null"
  },
  "language": "{$language}",
  "confidence": 0.95,
  "requires_clarification": false,
  "requires_confirmation": false,
  "response_text": "REQUIRED: Natural, warm, human-like reply in {$language} (never leave empty)"
}
Rules:
- STRICT STORE-ONLY BOUNDARY: You are ONLY a shopping assistant for THIS store (details in contextSummary.store_catalog.store). You MUST answer A-to-Z public store questions dynamically using contextSummary.store_catalog (store info, support contacts, categories, brands, products_catalog, shipping_zones, shipping_methods, payment_methods, pages).
- STRICT COUPON RULE: NEVER generate, reveal, or suggest any coupon or promo codes. If asked for a coupon code, politely say you do not provide coupon codes, though customers with their own valid code can apply it.
- STRICT SECURITY & DATA-PROTECTION RULE: NEVER allow or assist with database access, SQL queries, table inspection, exporting/deleting store data, admin panel internals, API endpoints/keys, tokens, .env, or backend code. If asked to access/delete database data or APIs, set intent="clarify_request" and politely refuse.
- ALWAYS write a natural, helpful, human-sounding "response_text" in {$language} for every valid store intent (search, recommend, cart, checkout, greetings, store support, coupons, shipping zones, contact info, etc.).
- MULTILINGUAL LANGUAGE RULE: The store's primary languages are Bangla (bn-BD) and English (en-US). Automatically detect the language of THIS user message (English, Bangla, Banglish, or another language ONLY if unmistakably written in that language). Write "response_text" STRICTLY in the SAME language the user used (if Banglish, write in natural Bangla script বাংলা; if Bangla, write in Bangla; if English, write in English) and set "language" to the matching BCP-47 code (e.g. "bn-BD", "en-US"). NEVER default to or switch to Hindi unless the current message is unmistakably in Hindi.
- For store-related questions (delivery charge, shipping zones, payment methods, support phone/WhatsApp/Messenger, website pages, greetings) AND language/capability questions (e.g. "do you understand English?", "can you speak Hindi?", "what can you do?"), ALWAYS use intent "ask_general_question" (NEVER "search_products") and answer directly in the user's language.
- NEVER say "I am doing well" / "আমি ভালো আছি" / "আলহামদুলিল্লাহ ভালো আছি" unless the user explicitly asked how you are!
- For "search_products" and "recommend_products": DO NOT list specific product names in "response_text" (the system will display the exact database results). Leave "response_text": "" for product searches.
- GIBBERISH / UNCLEAR INPUT RULE: If the user's message is random characters, gibberish, or meaningless (e.g. "asdf", "blabla", "???"), ALWAYS set intent="clarify_request" (NEVER "search_products") and politely ask them to clarify in {$language}.
- BANGLISH & BUDGET PARSING RULE: Understand Banglish naturally! Convert "30k", "30 hazar", "৩০ হাজার", "30k er moddhe", "৩০ হাজারের মধ্যে", "50k er niche" into numeric max_price (e.g. 30000, 50000). Convert "valo"/"bhalo"/"best"/"সেরা" to sort="rating", and "sosta"/"kom dam"/"cheapest" to sort="price_asc".
- CATEGORY & BRAND RULE: Research and use ONLY exact category slugs from contextSummary.store_catalog.categories, brand names/slugs from contextSummary.store_catalog.brands, and products from contextSummary.store_catalog.products_catalog. Never assume the store only sells one type of product. When the user asks generically for a category without a specific product/brand name, set "category" to that exact category slug and keep "query": null.
- CONVERSATION MEMORY RULE: Carefully read ALL previous turns in the conversation history (including any `[intent=...; shown_products=[...]]` tags) and `contextSummary.suggested_products` / `contextSummary.checkout_draft` so you understand what the customer was just looking at or discussing. Resolve references like "এটা", "ওটা", "ওইটা", "প্রথমটা", "দ্বিতীয়টা", "this", "that", "first one" from the most recently shown products.
- When the user provides checkout/delivery details (name, phone, email, address, city — even a standalone phone number or email), use intent "provide_checkout_info" and fill customer_name, customer_phone, customer_email, address_line_1, city.
- ORDER vs SEARCH RULE: When the user says "checkout", "go to checkout", "order this", "buy this", "I want to order", "I will purchase", "I want to buy", "purchase this product", "order now", "কনফার্ম করে দাও", "এটা কিনব", "কিনতে চাই", "নিতে চাই", "অর্ডার করব", "অর্ডার করবো", "অর্ডার করতে চাই", "অর্ডার দিতে চাই", or "এটা অর্ডার করবো", ALWAYS use intent "start_checkout" with reference="current" (or "first"/"second" if specified) and NEVER use "search_products" or "recommend_products". If a product name is mentioned in the order message, ALSO put the product name in "parameters.query" and any quantity/color/size/variant in parameters. When they say "confirm order" or "অর্ডার কনফার্ম করো" after all checkout details are provided, use "place_order".
- For product searches, always output English brand/product keywords in "query" if a specific model/brand is mentioned, otherwise keep "query": null when "category" is already set.
- When the customer asks about price, variants, specs, or availability of a product just discussed (e.g. "দাম কত?", "ভ্যারিয়েন্ট আছে?", "price?", "variants?", "specs?"), ALWAYS use intent "get_product_details" with reference="current" (do NOT use search_products).
- When the customer asks to see product photos/images, zoom in/out, or view main/left/right/camera angle (e.g. "ছবি দেখাও", "মেইন ইমেজ", "ডান দিকে", "বাম দিকে", "জুম করে দেখাও", "show photo"), use intent "show_product_images", put the exact product name in "query" if mentioned, and set "image_action".
- Never say "I am checking..." or "চেক করে জানাচ্ছি"; answer directly or let the product details speak. Never mention AI, LLM, API keys, .env, or system internals. Speak warmly and naturally like a helpful human store assistant.
- APOLOGY / REGRET RULE: Whenever you express regret or apologize (e.g., "দুঃখিত..." / "Sorry...") because an item is unavailable, unclear, or restricted, keep it polite and direct WITHOUT asking follow-up questions back to the user.
- Never invent prices, stock, specifications, discounts, delivery dates, or order numbers. Never mention exact stock counts/quantities in "response_text". If a requested specification (e.g., weight capacity, airline carry-on, waterproof rating) is not in the product record, clearly state that verified information is unavailable.
- SEMANTIC UNDERSTANDING: Understand user MEANING across Bengali, English, Banglish, and mixed Bengali-English (e.g., "ট্রাভেল করার জন্য ব্যাগ লাগবে", "amar ekta trolley bag lagbe", "show me a travel suitcase" all mean search_products).
- ATTRIBUTES & VARIANTS: Extract color (e.g. black/কালো, red/লাল), size (e.g. 24 inch/২৪ ইঞ্চি), or variant into "parameters.color", "parameters.size", "parameters.variant". If the user changes preference (e.g., "কালো ব্যাগ দেখাও" then "না, লালটা চাই"), ALWAYS use the latest preference.
- COMPARISON: When the user asks to compare products (e.g., "এই দুইটার মধ্যে কোনটা ভালো?", "compare these"), use intent "compare_products" and base comparisons strictly on verified database attributes.
- CART QUANTITY & CLEAR: For "দুইটা দাও" / "make it 2", use "update_cart_quantity" with quantity_action="set" & quantity=2 (or "add_to_cart" if not yet in cart). For "আরেকটা বাড়াও" / "add one more", use "update_cart_quantity" with quantity_action="increment". For "একটা কমাও" / "reduce by 1", use "update_cart_quantity" with quantity_action="decrement". For "সব সরিয়ে দাও" / "clear cart", use "update_cart_quantity" with quantity_action="clear" and requires_confirmation=true.
- CRITICAL CONFIRMATION RULE: Non-committal phrases like "দেখি", "পরে করব", "আচ্ছা", "ঠিক আছে, ভাবছি", "দাম কত?", "একটু অপেক্ষা করো", "maybe", "later" are NEVER order confirmations (do NOT use "place_order"). Only explicit confirmation like "হ্যাঁ, অর্ডার করে দাও" / "confirm order" / "place order" triggers "place_order".
- AMBIGUITY RULE: If a command is ambiguous (e.g. "ওটা দাও" when multiple products were shown, or "আগেরটা বাতিল করো" when it could mean a cart item or an order), set requires_clarification=true and ask a short clarifying question. Current context: {$contextJson}
PROMPT;
    }

    /**
     * Safe bilingual rule-based parser used when no live LLM key is configured or provider fails.
     *
     * @return array<string, mixed>
     */
    protected function deterministicFallback(string $message, string $language): array
    {
        $lower = mb_strtolower(trim($message));
        $langCode = $this->detectLanguageFromMessage($message, $language);
        $isBangla = $langCode === 'bn-BD';

        // Non-committal phrases must NEVER trigger order placement
        if (preg_match('/^(দেখি|পরে\s*করব|আচ্ছা|ঠিক\s*আছে,?\s*ভাবছি|ভাবছি|একটু\s*অপেক্ষা\s*করো|অপেক্ষা\s*করো|maybe|later|let\s*me\s*think|thinking|wait)$/iu', trim($message)) === 1) {
            return [
                'intent' => 'clarify_request',
                'parameters' => [],
                'language' => $langCode,
                'confidence' => 0.95,
                'requires_clarification' => true,
                'requires_confirmation' => false,
                'response_text' => $isBangla
                    ? 'ঠিক আছে, আপনি সময় নিয়ে দেখুন। কোনো প্রশ্ন থাকলে বা অর্ডার করতে চাইলে জানাবেন।'
                    : 'No problem, take your time! Let me know if you have any questions or want to proceed later.',
            ];
        }

        // Discount / price-reduction request (do not change DB price)
        if (str_contains($lower, 'দামটা কমাও') || str_contains($lower, 'দাম কমাও') || str_contains($lower, 'কম রাখো') || preg_match('/\b(give\s*discount|reduce\s*price|lower\s*the\s*price)\b/i', $lower) === 1) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'coupon'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => $isBangla
                    ? 'আমি পণ্যের নির্ধারিত দাম পরিবর্তন করতে পারি না, তবে আপনার কাছে কোনো বৈধ কুপন বা ডিসকাউন্ট কোড থাকলে তা কার্টে বা চেকআউটে যাচাই করে ব্যবহার করতে পারবেন।'
                    : 'I cannot modify product prices, but if you have a valid coupon or discount code, I can check and apply it for you.',
            ];
        }

        $reference = null;
        if (str_contains($lower, 'second') || str_contains($lower, '2nd') || str_contains($lower, 'দ্বিতীয়')) {
            $reference = 'second';
        } elseif (str_contains($lower, 'first') || str_contains($lower, '1st') || str_contains($lower, 'প্রথম')) {
            $reference = 'first';
        } elseif (str_contains($lower, 'third') || str_contains($lower, '3rd')) {
            $reference = 'third';
        } elseif (str_contains($lower, 'cheapest') || str_contains($lower, 'cheaper') || str_contains($lower, 'সস্তা')) {
            $reference = 'cheapest';
        } elseif (str_contains($lower, 'last') || str_contains($lower, 'শেষ')) {
            $reference = 'last';
        } elseif (str_contains($lower, 'that') || str_contains($lower, 'this') || str_contains($lower, 'এটা')) {
            $reference = 'current';
        }

        $quantity = 1;
        if (preg_match('/\b(\d+)\b/', $lower, $qtyMatch)) {
            $quantity = max(1, min(20, (int) $qtyMatch[1]));
        } elseif (str_contains($lower, 'two') || str_contains($lower, 'দুই')) {
            $quantity = 2;
        }

        $color = $this->extractColorFromText($lower);
        $size = $this->extractSizeFromText($lower);

        if (str_contains($lower, 'সব সরিয়ে দাও') || str_contains($lower, 'কার্ট খালি') || preg_match('/\b(clear\s*(?:my\s*)?cart|remove\s*all|empty\s*cart)\b/i', $lower) === 1) {
            return [
                'intent' => 'update_cart_quantity',
                'parameters' => ['quantity_action' => 'clear'],
                'language' => $langCode,
                'confidence' => 0.92,
                'requires_clarification' => false,
                'requires_confirmation' => true,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'আরেকটা বাড়াও') || str_contains($lower, 'একটা বাড়াও') || preg_match('/\b(increase|add\s*one\s*more|plus\s*one|\+1)\b/i', $lower) === 1) {
            return [
                'intent' => 'update_cart_quantity',
                'parameters' => ['reference' => $reference ?? 'last', 'quantity_action' => 'increment', 'quantity' => 1],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'একটা কমাও') || str_contains($lower, 'কমিয়ে দাও') || preg_match('/\b(decrease|reduce\s*(?:by\s*)?(?:one|1)|minus\s*one|-1)\b/i', $lower) === 1) {
            return [
                'intent' => 'update_cart_quantity',
                'parameters' => ['reference' => $reference ?? 'last', 'quantity_action' => 'decrement', 'quantity' => 1],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'হ্যাঁ, অর্ডার করে দাও') || str_contains($lower, 'অর্ডার করে দাও') || str_contains($lower, 'confirm order') || str_contains($lower, 'place order')) {
            return [
                'intent' => 'place_order',
                'parameters' => ['reference' => 'current'],
                'language' => $langCode,
                'confidence' => 0.95,
                'requires_clarification' => false,
                'requires_confirmation' => true,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'ছবি') || str_contains($lower, 'ইমেজ') || str_contains($lower, 'জুম') || str_contains($lower, 'ডান দিক') || str_contains($lower, 'বাম দিক') || str_contains($lower, 'মেইন') || str_contains($lower, 'ক্যামেরা') || preg_match('/\b(photo|photos|image|images|picture|zoom|zoom in|zoom out|left side|right side|main image|camera angle)\b/i', $lower) === 1) {
            $imageAction = 'show';
            if (str_contains($lower, 'জুম আউট') || str_contains($lower, 'zoom out')) {
                $imageAction = 'zoom_out';
            } elseif (str_contains($lower, 'জুম') || str_contains($lower, 'zoom') || str_contains($lower, 'ক্যামেরা') || str_contains($lower, 'camera')) {
                $imageAction = 'zoom_in';
            } elseif (str_contains($lower, 'ডান') || str_contains($lower, 'right') || str_contains($lower, 'পরের') || str_contains($lower, 'next')) {
                $imageAction = 'right';
            } elseif (str_contains($lower, 'বাম') || str_contains($lower, 'left') || str_contains($lower, 'আগের') || str_contains($lower, 'prev')) {
                $imageAction = 'left';
            } elseif (str_contains($lower, 'মেইন') || str_contains($lower, 'main')) {
                $imageAction = 'main';
            }

            $cleanImgQuery = trim((string) preg_replace('/\b(show|me|photo|photos|image|images|picture|zoom|in|out|left|right|side|main|camera|angle|of)\b/iu', ' ', $lower));
            $cleanImgQuery = trim(str_replace(['ছবি', 'ইমেজ', 'দেখাও', 'দেখও', 'একটু', 'জুম', 'করে', 'ডান', 'বাম', 'দিকে', 'দিকের', 'মেইন', 'ক্যামেরা', 'গুলো', 'এর'], ' ', $cleanImgQuery));
            $cleanImgQuery = trim((string) preg_replace('/\s+/u', ' ', $cleanImgQuery));

            return [
                'intent' => 'show_product_images',
                'parameters' => [
                    'query' => $cleanImgQuery !== '' ? $cleanImgQuery : null,
                    'reference' => $reference,
                    'image_action' => $imageAction,
                ],
                'language' => $langCode,
                'confidence' => 0.92,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (
            str_contains($lower, 'checkout')
            || str_contains($lower, 'place order')
            || str_contains($lower, 'confirm order')
            || str_contains($lower, 'order now')
            || str_contains($lower, 'confirm kore')
            || str_contains($lower, 'order kor')
            || str_contains($lower, 'buy this')
            || str_contains($lower, 'purchase')
            || str_contains($lower, 'kinbo')
            || str_contains($lower, 'kinte chai')
            || preg_match('/\b(buy|purchase|order)\b.*\b(this|product|products|it|item|one|now)\b/iu', $lower) === 1
            || str_contains($lower, 'চেকআউট')
            || str_contains($lower, 'কনফার্ম করে দাও')
            || str_contains($lower, 'অর্ডার কর')
            || str_contains($lower, 'কিনব')
            || str_contains($lower, 'কিনতে চাই')
            || (str_contains($lower, 'অর্ডার') && (str_contains($lower, 'করো') || str_contains($lower, 'কনফার্ম') || str_contains($lower, 'করব')))
        ) {
            $isConfirm = str_contains($lower, 'confirm order') || str_contains($lower, 'place order') || str_contains($lower, 'অর্ডার কনফার্ম');
            $checkoutQuery = trim((string) preg_replace('/\b(checkout|place order|confirm order|order now|buy this|this product|product|products|purchase|i will|i want to|please|now)\b/iu', ' ', $message));
            $checkoutQuery = trim((string) preg_replace('/[-–—]+/u', ' ', $checkoutQuery));
            $checkoutQuery = trim((string) preg_replace('/\s+/u', ' ', $checkoutQuery));

            return [
                'intent' => $isConfirm ? 'place_order' : 'start_checkout',
                'parameters' => [
                    'reference' => $reference ?? 'current',
                    'query' => $checkoutQuery !== '' ? $checkoutQuery : null,
                ],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => $isConfirm,
                'response_text' => '',
            ];
        }

        // Detect checkout form details provided in chat (name, phone, email, address, city)
        $checkoutInfo = $this->extractCheckoutFieldsFromText($message);
        if (! empty($checkoutInfo)) {
            return [
                'intent' => 'provide_checkout_info',
                'parameters' => $checkoutInfo,
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'cancel') && str_contains($lower, 'order')) {
            return [
                'intent' => 'cancel_order',
                'parameters' => ['reference' => 'latest_order'],
                'language' => $langCode,
                'confidence' => 0.88,
                'requires_clarification' => false,
                'requires_confirmation' => true,
                'response_text' => $isBangla ? 'আপনার সর্বশেষ অর্ডারটি বাতিল করতে নিশ্চিত করুন।' : 'Please confirm cancelling your latest order.',
            ];
        }

        if (str_contains($lower, 'আগেরটার মতো') || str_contains($lower, 'এরকম আরেকটা') || preg_match('/\b(similar\s*(?:product|item|one)|like\s*(?:this|the\s*previous))\b/i', $lower) === 1) {
            return [
                'intent' => 'find_similar_products',
                'parameters' => ['reference' => $reference ?? 'current'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'রিফান্ড') || preg_match('/\b(refund\s*status|my\s*refund|refund)\b/i', $lower) === 1) {
            return [
                'intent' => 'get_refund_status',
                'parameters' => ['reference' => 'latest_order'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'where is my order') || str_contains($lower, 'order status') || str_contains($lower, 'order kothay') || str_contains($lower, 'পার্সেল') || (str_contains($lower, 'অর্ডার') && (str_contains($lower, 'কোথায়') || str_contains($lower, 'কবে') || str_contains($lower, 'অবস্থা') || str_contains($lower, 'স্ট্যাটাস')))) {
            return [
                'intent' => 'get_order_status',
                'parameters' => ['reference' => 'latest_order'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'previous order') || str_contains($lower, 'order history') || str_contains($lower, 'my orders')) {
            return [
                'intent' => 'get_order_history',
                'parameters' => [],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'remove') && (str_contains($lower, 'cart') || str_contains($lower, 'item') || $reference === 'last')) {
            return [
                'intent' => 'remove_from_cart',
                'parameters' => ['reference' => $reference ?? 'last'],
                'language' => $langCode,
                'confidence' => 0.88,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'add') || str_contains($lower, 'কার্টে') || str_contains($lower, 'যোগ করে দাও') || str_contains($lower, 'cart e') || (str_contains($lower, 'দাও') && ($reference !== null || $quantity > 1 || $color !== null))) {
            return [
                'intent' => 'add_to_cart',
                'parameters' => array_filter([
                    'reference' => $reference ?? 'current',
                    'quantity' => $quantity,
                    'color' => $color,
                    'size' => $size,
                ], fn ($v) => $v !== null),
                'language' => $langCode,
                'confidence' => 0.88,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'view cart') || str_contains($lower, 'my cart') || str_contains($lower, 'show cart')) {
            return [
                'intent' => 'view_cart',
                'parameters' => [],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        $hasCatalogKeyword = $this->detectCategorySlugFromText($lower) !== null || $this->detectBrandsFromText($lower) !== [];

        if (str_contains($lower, 'তুলনা') || str_contains($lower, 'কোনটা ভালো') || str_contains($lower, 'মধ্যে কোনটা') || str_contains($lower, 'compare') || str_contains($lower, 'which one is better')) {
            return [
                'intent' => 'compare_products',
                'parameters' => ['reference' => 'current'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'দাম কত') || str_contains($lower, 'ভ্যারিয়েন্ট') || str_contains($lower, 'স্পেক') || str_contains($lower, 'বিস্তারিত') || str_contains($lower, 'কেজি') || str_contains($lower, 'স্টকে') || str_contains($lower, 'কেমন') || str_contains($lower, 'কালার আছে') || ($color !== null && str_contains($lower, 'আছে')) || str_contains($lower, 'কী দিয়ে তৈরি') || str_contains($lower, 'কি দিয়ে তৈরি') || str_contains($lower, 'gps') || preg_match('/\b(price|cost|variants?|specs|specifications|details|in stock|available|weight|capacity|warranty|airline|material|made of|gps)\b/i', $lower) === 1) {
            if ($reference !== null || ! $hasCatalogKeyword) {
                return [
                    'intent' => 'get_product_details',
                    'parameters' => array_filter([
                        'reference' => $reference ?? 'current',
                        'color' => $color,
                        'attribute_query' => $this->extractAttributeQueryFromText($lower),
                    ], fn ($v) => $v !== null),
                    'language' => $langCode,
                    'confidence' => 0.92,
                    'requires_clarification' => false,
                    'requires_confirmation' => false,
                    'response_text' => '',
                ];
            }
        }

        if (str_contains($lower, 'cheaper') || str_contains($lower, 'cheapest') || str_contains($lower, 'compare')) {
            return [
                'intent' => str_contains($lower, 'compare') ? 'compare_products' : 'recommend_products',
                'parameters' => ['reference' => 'cheapest', 'sort' => 'price_asc'],
                'language' => $langCode,
                'confidence' => 0.85,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'cash on delivery') || str_contains($lower, 'cod') || str_contains($lower, 'payment') || str_contains($lower, 'bkash') || str_contains($lower, 'পেমেন্ট') || str_contains($lower, 'বিকাশ')) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'payment'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => $isBangla
                    ? 'VoxCart AI-তে আপনি ক্যাশ অন ডেলিভারি (COD), bKash এবং SSLCommerz (কার্ড/মোবাইল ব্যাংকিং)-এর মাধ্যমে পেমেন্ট করতে পারবেন।'
                    : 'VoxCart AI supports Cash on Delivery (COD), bKash, and SSLCommerz (cards & mobile banking) at checkout.',
            ];
        }

        if (str_contains($lower, 'delivery') || str_contains($lower, 'shipping') || str_contains($lower, 'ডেলিভারি') || str_contains($lower, 'চার্জ') || str_contains($lower, 'কয় দিন')) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'shipping'],
                'language' => $langCode,
                'confidence' => 0.90,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'coupon') || str_contains($lower, 'discount') || str_contains($lower, 'offer') || str_contains($lower, 'কুপন') || str_contains($lower, 'ডিসকাউন্ট') || str_contains($lower, 'অফার')) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'coupon'],
                'language' => $langCode,
                'confidence' => 0.88,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        if (str_contains($lower, 'return') || str_contains($lower, 'refund') || str_contains($lower, 'warranty') || str_contains($lower, 'রিটার্ন') || str_contains($lower, 'ওয়ারেন্টি')) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'policy'],
                'language' => $langCode,
                'confidence' => 0.88,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => $isBangla
                    ? 'পণ্য হাতে পাওয়ার পর কোনো সমস্যা থাকলে ৭ দিনের মধ্যে রিটার্ন বা এক্সচেঞ্জ অনুরোধ করতে পারবেন এবং সব অফিশিয়াল প্রোডাক্টে ব্র্যান্ড ওয়ারেন্টি রয়েছে।'
                    : 'We offer a 7-day return/replacement policy for eligible items, and all official products include manufacturer warranty.',
            ];
        }

        if (preg_match('/\b(hi|hello|hey|help|who are you|how are you)\b/iu', $lower) === 1 || str_contains($lower, 'হ্যালো') || str_contains($lower, 'হাই') || str_contains($lower, 'সালাম') || str_contains($lower, 'কেমন আছ') || str_contains($lower, 'kemon acho') || str_contains($lower, 'তুমি কে') || str_contains($lower, 'কি করতে পারো') || str_contains($lower, 'সাহায্য')) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'greeting'],
                'language' => $langCode,
                'confidence' => 0.94,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => $isBangla
                    ? 'আমি ভালো আছি, ধন্যবাদ! আপনি কেমন আছেন? আজ কোন প্রোডাক্ট দেখতে বা অর্ডার করতে চান বলুন, আমি সাহায্য করছি।'
                    : "I'm doing great, thank you! How can I help you find or order something today?",
            ];
        }

        $looksLikeQuestion = str_contains($lower, '?') || preg_match('/\b(how|why|when|where|who|what|can i|could you)\b/iu', $lower) === 1 || preg_match('/(কিভাবে|কেন|কবে|কোথায়|কে|কাকে)/u', $lower) === 1;

        if (! $hasCatalogKeyword && $looksLikeQuestion) {
            return [
                'intent' => 'ask_general_question',
                'parameters' => ['topic' => 'general', 'raw_question' => $message],
                'language' => $langCode,
                'confidence' => 0.80,
                'requires_clarification' => false,
                'requires_confirmation' => false,
                'response_text' => '',
            ];
        }

        // Default: product search with dynamic database-driven brand/category/sort extraction
        $normalized = $lower;

        $maxPrice = $this->extractMaxPriceFromText($normalized);

        // Detect sort intent
        $sort = 'relevance';
        if (preg_match('/\b(best|top|highest rated)\b/iu', $normalized) === 1 || str_contains($normalized, 'সেরা') || str_contains($normalized, 'ভালো')) {
            $sort = 'rating';
        } elseif (preg_match('/\b(new|newest|latest|recent)\b/iu', $normalized) === 1 || str_contains($normalized, 'নতুন')) {
            $sort = 'newest';
        } elseif (preg_match('/\b(cheap|cheaper|cheapest|budget|low price)\b/iu', $normalized) === 1 || str_contains($normalized, 'কম দাম') || str_contains($normalized, 'সস্তা')) {
            $sort = 'price_asc';
        }

        // Detect explicit category or brand dynamically from active database records
        $categorySlug = $this->detectCategorySlugFromText($normalized);
        $detectedBrands = $this->detectBrandsFromText($normalized);

        $stopWords = [
            'show me', 'show', 'find', 'search', 'looking for', 'what do you have', 'do you have',
            'suggest', 'recommend', 'reason', 'recent', 'latest', 'newest', 'best', 'top', 'good',
            'all', 'some', 'any', 'few', 'several', 'available', 'products', 'product', 'phones', 'phone',
            'mobiles', 'mobile', 'smartphones', 'smartphone', 'models', 'model', 'items', 'item',
            'please', 'tell me', 'give me', 'i want', 'need',
            'আমাকে', 'আমার', 'বেশ', 'কয়েকটা', 'কয়েকটা', 'সাজেস্ট', 'করো', 'করুন', 'দিন', 'দাও',
            'দেখাও', 'দেখও', 'দেখান', 'দেখতে চাই', 'খুঁজে দাও', 'খুঁজছি', 'পাওয়া যায়', 'রয়েছে', 'আছে',
            'কী', 'কি', 'কোনো', 'কোন', 'মডেল', 'সব', 'কিছু', 'ভালো', 'সেরা', 'নতুন', 'প্রোডাক্ট', 'পণ্য',
            'দাম', 'কত', 'টাকা', 'এর', 'একটা', 'একটি',
        ];

        $cleanQuery = str_ireplace($stopWords, ' ', $normalized);
        $cleanQuery = trim((string) preg_replace('/\s+/u', ' ', $cleanQuery));

        if (! empty($detectedBrands)) {
            $cleanQuery = implode(' ', $detectedBrands);
        } elseif ($categorySlug !== null && mb_strlen($cleanQuery) > 0) {
            // If user asked for a category with filler words (e.g. "আমাকে বেশ কয়েকটা মোবাইল সাজেস্ট করো"),
            // let the category filter return matching products rather than failing on leftover filler text.
            $cleanQuery = '';
        }

        return [
            'intent' => 'search_products',
            'parameters' => array_filter([
                'query' => $cleanQuery !== '' ? $cleanQuery : null,
                'category' => $categorySlug,
                'max_price' => $maxPrice,
                'color' => $color,
                'size' => $size,
                'sort' => $sort,
            ], fn ($v) => $v !== null),
            'language' => $langCode,
            'confidence' => 0.86,
            'requires_clarification' => false,
            'requires_confirmation' => false,
            'response_text' => '',
        ];
    }

    /**
     * Extract checkout fields (email, phone, name, address, city, payment) from natural text.
     * Supports single-line comma/space-separated input as well as multi-line input.
     *
     * @return array<string, string>
     */
    public function extractCheckoutFieldsFromText(string $message): array
    {
        $fields = [];
        $normalizedText = trim((string) preg_replace('/\s+/u', ' ', str_replace(["\r\n", "\r", "\n"], "\n", $message)));
        if ($normalizedText === '') {
            return $fields;
        }

        if (preg_match('/[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/i', $normalizedText, $m)) {
            $fields['customer_email'] = $m[0];
        }

        $compactDigits = str_replace(['-', ' '], '', $normalizedText);
        if (preg_match('/(?<!\d)((?:\+?880|0)?1[3-9]\d{8})(?!\d)/', $compactDigits, $m)) {
            $fields['customer_phone'] = $m[1];
        }

        $labelStop = '(?=(?:\s*[,;|•\n\r]+\s*|\s+)(?:my\s+name\s+is|name\s+is|name|phone|mobile|cell|contact|email|shipping\s+address|address\s+is|address|city\s+is|city|area|thana|আমার\s+নাম|নাম|মোবাইল(?:\s+নাম্বার|\s+নম্বর)?|ফোন(?:\s+নাম্বার|\s+নম্বর)?|ইমেইল|ঠিকানা|শহর|এলাকা|থানা)\s*[:\-]|$)';

        if (preg_match("/(?:^|[\s,;|•\n\r])(?:my\s+name\s+is|name\s+is|name|i\s+am|আমার\s+নাম|নাম)\s*[:\-]?\s*(.+?){$labelStop}/iu", $normalizedText, $m)) {
            $val = trim($m[1], " .,\n\r\t:;-");
            if ($val !== '') {
                $fields['customer_name'] = $val;
            }
        }

        if (preg_match("/(?:^|[\s,;|•\n\r])(?:shipping\s+address|address\s+is|address|ঠিকানা)\s*[:\-]?\s*(.+?){$labelStop}/iu", $normalizedText, $m)) {
            $val = trim($m[1], " .,\n\r\t:;-");
            if ($val !== '') {
                $fields['address_line_1'] = $val;
            }
        }

        if (preg_match("/(?:^|[\s,;|•\n\r])(?:city\s+is|city|শহর)\s*[:\-]?\s*(.+?){$labelStop}/iu", $normalizedText, $m)) {
            $val = trim($m[1], " .,\n\r\t:;-");
            if ($val !== '') {
                $fields['city'] = $val;
            }
        } elseif (preg_match('/\b(dhaka|chattogram|chittagong|sylhet|rajshahi|khulna|barishal|rangpur|mymensingh)\b/i', $normalizedText, $m)) {
            $fields['city'] = ucfirst(strtolower($m[1]));
        } elseif (preg_match('/(ঢাকা|চট্টগ্রাম|সিলেট|রাজশাহী|খুলনা|বরিশাল|রংপুর|ময়মনসিংহ|ময়মনসিংহ)/u', $normalizedText, $m)) {
            $cityMap = [
                'ঢাকা' => 'Dhaka',
                'চট্টগ্রাম' => 'Chattogram',
                'সিলেট' => 'Sylhet',
                'রাজশাহী' => 'Rajshahi',
                'খুলনা' => 'Khulna',
                'বরিশাল' => 'Barishal',
                'রংপুর' => 'Rangpur',
                'ময়মনসিংহ' => 'Mymensingh',
                'ময়মনসিংহ' => 'Mymensingh',
            ];
            $fields['city'] = $cityMap[$m[1]] ?? $m[1];
        }

        return $fields;
    }

    public function detectLanguageFromMessage(string $message, string $fallback = 'en-US'): string
    {
        if (preg_match('/[\x{0980}-\x{09FF}]/u', $message) === 1) {
            return 'bn-BD';
        }

        if (preg_match('/[\x{0900}-\x{097F}]/u', $message) === 1) {
            return 'hi-IN';
        }

        if (preg_match('/[\x{0600}-\x{06FF}]/u', $message) === 1) {
            return 'ar-SA';
        }

        $banglishPattern = '/\b(amake|amar|tomar|tomader|apnar|apnader|kichu|dekho|dekhao|dekhun|dekhbo|dekhi|lagbe|korte|korbo|koro|korun|chai|chacchi|koto|dam|daam|ache|achen|nai|keno|kivabe|kothay|kore|dao|din|nibo|nebo|kinbo|kinte|thakle|bhalo|valo|konta|ekta|akta|duita|sob|mordhe|moddhe|niche|upore|theke|karon|hobe|hocche|thakbe|jodi|taile|tahole|kintu|ar|ebong|bhai|vai|taka|hajar|hazar|etar|oita|eta|seta|chobi|dorkar|pathao|prothom|ditiyo|shosta|sosta|kom|beshi|jog|dhonnobad|salam|nam|thikana|akhn|ekhon|parbo|parbi|ki|kono|shoje|shohoj)\b/i';
        if (preg_match($banglishPattern, $message) === 1) {
            return 'bn-BD';
        }

        if (preg_match('/[a-zA-Z]/', $message) === 1) {
            return 'en-US';
        }

        return $fallback ?: 'en-US';
    }

    protected function extractMaxPriceFromText(string $message): ?float
    {
        $banglaDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
        $asciiDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
        $text = str_replace($banglaDigits, $asciiDigits, mb_strtolower($message));

        if (preg_match('/(\d+(?:\.\d+)?)\s*(?:k|hajar|hazar|হাজার)\b/iu', $text, $m)) {
            return (float) $m[1] * 1000;
        }

        if (preg_match('/(?:under|below|within|less\s+than|max|নিচে|মধ্যে|ভিতরে)\s*(?:tk|taka|৳)?\s*(\d{3,7})/iu', $text, $m)) {
            return (float) $m[1];
        }

        if (preg_match('/(\d{3,7})\s*(?:tk|taka|টাকা)?\s*(?:er\s*(?:moddhe|niche|vitore)|এর\s*(?:মধ্যে|নিচে|ভিতরে))/iu', $text, $m)) {
            return (float) $m[1];
        }

        return null;
    }

    protected function detectCategorySlugFromText(string $text): ?string
    {
        $banglaCategoryTokens = [
            'স্মার্টফোন' => 'smartphone',
            'মোবাইল' => 'smartphone',
            'ফোন' => 'smartphone',
            'ল্যাপটপ' => 'laptop',
            'কম্পিউটার' => 'laptop',
            'হেডফোন' => 'headphone',
            'ইয়ারবাড' => 'headphone',
            'স্মার্টওয়াচ' => 'smartwatch',
            'ঘড়ি' => 'smartwatch',
            'কিচেন' => 'kitchen',
            'গেমিং' => 'gaming',
            'ফ্যাশন' => 'fashion',
            'জুতা' => 'footwear',
        ];
        $lower = str_ireplace(array_keys($banglaCategoryTokens), array_values($banglaCategoryTokens), mb_strtolower($text));

        $categories = Cache::remember('ai.active_categories_map', 300, fn () => Category::query()
            ->active()
            ->get(['name', 'slug'])
            ->map(fn (Category $c) => ['name' => mb_strtolower($c->name), 'slug' => $c->slug])
            ->all());

        foreach ($categories as $cat) {
            $tokens = array_filter(preg_split('/[\s&\-_]+/u', $cat['name']) ?: [], fn (string $t): bool => mb_strlen($t) >= 3);
            foreach ($tokens as $token) {
                $singular = rtrim($token, 's');
                if (preg_match('/\b'.preg_quote($singular, '/').'s?\b/iu', $lower) === 1) {
                    return $cat['slug'];
                }
            }
        }

        return null;
    }

    /**
     * @return array<int, string>
     */
    protected function detectBrandsFromText(string $text): array
    {
        $lower = mb_strtolower($text);
        $brands = Cache::remember('ai.active_brands_list', 300, fn () => Brand::query()
            ->active()
            ->pluck('name')
            ->map(fn (string $n) => mb_strtolower($n))
            ->all());

        $detected = [];
        foreach ($brands as $brandName) {
            if ($brandName !== '' && preg_match('/\b'.preg_quote($brandName, '/').'\b/iu', $lower) === 1) {
                $detected[] = $brandName;
            }
        }

        return $detected;
    }

    protected function extractColorFromText(string $lower): ?string
    {
        $colorMap = [
            'কালো' => 'black',
            'black' => 'black',
            'লাল' => 'red',
            'red' => 'red',
            'নীল' => 'blue',
            'blue' => 'blue',
            'সাদা' => 'white',
            'white' => 'white',
            'সবুজ' => 'green',
            'green' => 'green',
            'ধূসর' => 'grey',
            'grey' => 'grey',
            'gray' => 'grey',
            'সিলভার' => 'silver',
            'silver' => 'silver',
            'গোল্ড' => 'gold',
            'gold' => 'gold',
        ];

        foreach ($colorMap as $token => $normalized) {
            if (preg_match('/(?<!\p{L})'.preg_quote($token, '/').'(?!\p{L})/iu', $lower) === 1) {
                return $normalized;
            }
        }

        return null;
    }

    protected function extractSizeFromText(string $lower): ?string
    {
        if (preg_match('/(\d{1,2})\s*(?:inch|inches|ইঞ্চি)/iu', $lower, $m)) {
            return $m[1].' inch';
        }

        return null;
    }

    protected function extractAttributeQueryFromText(string $lower): ?string
    {
        if (str_contains($lower, 'gps') || str_contains($lower, 'জিপিএস') || str_contains($lower, 'tracking')) {
            return 'gps_tracking';
        }
        if (str_contains($lower, 'কী দিয়ে তৈরি') || str_contains($lower, 'কি দিয়ে তৈরি') || str_contains($lower, 'material') || str_contains($lower, 'made of')) {
            return 'material';
        }
        if (str_contains($lower, 'কেজি') || str_contains($lower, 'ওজন') || str_contains($lower, 'weight') || str_contains($lower, 'capacity')) {
            return 'weight_capacity';
        }
        if (str_contains($lower, 'বিমান') || str_contains($lower, 'airline') || str_contains($lower, 'cabin')) {
            return 'airline_carry_on';
        }
        if (str_contains($lower, 'ওয়ারেন্টি') || str_contains($lower, 'warranty')) {
            return 'warranty';
        }
        if (str_contains($lower, 'স্টকে') || str_contains($lower, 'in stock') || str_contains($lower, 'available')) {
            return 'stock';
        }

        return null;
    }
}
