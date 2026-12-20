<?php

namespace App\Services\AI;

use Illuminate\Validation\ValidationException;

class IntentValidator
{
    public const ALLOWED_INTENTS = [
        'search_products',
        'get_product_details',
        'show_product_images',
        'compare_products',
        'recommend_products',
        'find_similar_products',
        'add_to_cart',
        'update_cart_quantity',
        'remove_from_cart',
        'view_cart',
        'apply_coupon',
        'start_checkout',
        'select_address',
        'select_payment_method',
        'provide_checkout_info',
        'place_order',
        'get_order_status',
        'get_order_history',
        'get_refund_status',
        'cancel_order',
        'ask_general_question',
        'clarify_request',
    ];

    public const HIGH_IMPACT_INTENTS = [
        'place_order',
        'cancel_order',
    ];

    /**
     * Validate and normalize AI output against the strict schema.
     *
     * @param  array<string, mixed>  $raw
     * @return array<string, mixed>
     *
     * @throws ValidationException
     */
    public function validate(array $raw): array
    {
        $intent = (string) ($raw['intent'] ?? 'clarify_request');
        if (! in_array($intent, self::ALLOWED_INTENTS, true)) {
            $intent = 'clarify_request';
        }

        $parameters = is_array($raw['parameters'] ?? null) ? $raw['parameters'] : [];
        $confidence = max(0.0, min(1.0, (float) ($raw['confidence'] ?? 0.5)));

        return [
            'intent' => $intent,
            'parameters' => $parameters,
            'language' => (string) ($raw['language'] ?? 'en-US'),
            'confidence' => $confidence,
            'requires_clarification' => (bool) ($raw['requires_clarification'] ?? false),
            'requires_confirmation' => in_array($intent, self::HIGH_IMPACT_INTENTS, true)
                || (bool) ($raw['requires_confirmation'] ?? false),
            'response_text' => (string) ($raw['response_text'] ?? ''),
        ];
    }
}
