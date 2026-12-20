<?php

namespace App\Services\AI;

use App\Models\Product;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use Illuminate\Support\Facades\Cache;

class KnowledgeRepository
{
    /**
     * Retrieve verified store policies, delivery charges, payment methods, and FAQs with source tracking.
     *
     * @return array<string, mixed>
     */
    public function getBusinessKnowledge(): array
    {
        return Cache::remember('ai.business_knowledge_v1', 300, function (): array {
            $shippingMethods = ShippingMethod::query()
                ->active()
                ->get(['name', 'charge', 'estimated_days'])
                ->map(fn (ShippingMethod $m) => [
                    'name' => $m->name,
                    'charge_bdt' => (float) $m->charge,
                    'estimated_days' => $m->estimated_days,
                ])
                ->all();

            $shippingZones = ShippingZone::query()
                ->where('is_active', true)
                ->get(['name', 'cities'])
                ->toArray();

            return [
                'source' => 'database_and_config',
                'updated_at' => now()->toIso8601String(),
                'delivery_policy' => [
                    'methods' => $shippingMethods,
                    'zones' => $shippingZones,
                    'source' => 'shipping_methods & shipping_zones tables',
                ],
                'return_refund_policy' => [
                    'return_window_days' => 7,
                    'eligible_condition' => 'Unused, original packaging, damaged or wrong item received',
                    'refund_timeline_days' => '5-7 working days after inspection',
                    'source' => 'store_policy_config',
                ],
                'warranty_policy' => [
                    'coverage' => 'Official manufacturer/brand warranty where specified on product record',
                    'source' => 'store_policy_config',
                ],
                'payment_methods' => [
                    'methods' => ['Cash on Delivery (COD)', 'bKash', 'SSLCommerz'],
                    'source' => 'payment_gateway_config',
                ],
                'support' => [
                    'phone' => config('voxcart.support_phone'),
                    'whatsapp' => config('voxcart.support_whatsapp'),
                    'messenger' => config('voxcart.support_messenger'),
                    'source' => 'voxcart_config',
                ],
                'faqs' => [
                    [
                        'topic' => 'delivery_outside_dhaka',
                        'answer_bn' => 'ঢাকার বাইরে ডেলিভারি চার্জ ও সময় আপনার নির্বাচিত শিপিং মেথড অনুযায়ী নির্ধারিত হয়।',
                        'answer_en' => 'Delivery charges and timelines outside Dhaka depend on the active shipping method.',
                    ],
                    [
                        'topic' => 'return_refund',
                        'answer_bn' => 'পণ্য হাতে পাওয়ার ৭ দিনের মধ্যে অব্যবহৃত ও মূল প্যাকেজিংয়ে থাকলে রিটার্ন বা রিফান্ডের আবেদন করা যাবে। রিফান্ড প্রসেস হতে ৫-৭ কর্মদিবস লাগে।',
                        'answer_en' => 'Eligible unused items in original packaging can be returned within 7 days. Refunds take 5-7 working days.',
                    ],
                ],
            ];
        });
    }

    /**
     * Query verified product specifications and check whether a specific attribute exists.
     *
     * @return array{found: bool, value: string|null, source: string}
     */
    public function queryProductAttribute(Product $product, string $attributeKey): array
    {
        $specs = is_array($product->specifications) ? $product->specifications : [];
        $normalized = [];
        foreach ($specs as $k => $v) {
            $normalized[mb_strtolower((string) $k)] = $v;
        }

        $aliases = match ($attributeKey) {
            'weight_capacity' => ['weight_capacity', 'max_weight', 'capacity', 'load_capacity'],
            'material' => ['material', 'shell', 'fabric', 'body_material'],
            'warranty' => ['warranty', 'warranty_period', 'guarantee'],
            'gps_tracking' => ['gps', 'gps_tracking', 'tracker'],
            'airline_carry_on' => ['airline_carry_on', 'cabin_size', 'carry_on'],
            default => [mb_strtolower($attributeKey)],
        };

        foreach ($aliases as $alias) {
            if (isset($normalized[$alias]) && $normalized[$alias] !== '' && $normalized[$alias] !== null) {
                return [
                    'found' => true,
                    'value' => (string) $normalized[$alias],
                    'source' => "products.specifications[{$alias}] (id:{$product->id})",
                ];
            }
        }

        return [
            'found' => false,
            'value' => null,
            'source' => "products.specifications (id:{$product->id})",
        ];
    }

    /**
     * Answer verified store policy questions directly from backend knowledge.
     */
    public function answerPolicyQuestion(string $topic, bool $isBangla): ?string
    {
        $knowledge = $this->getBusinessKnowledge();

        if ($topic === 'shipping') {
            $methods = $knowledge['delivery_policy']['methods'] ?? [];
            if ($methods !== []) {
                $summary = collect($methods)
                    ->map(fn ($m) => "{$m['name']}: ৳".number_format((float) $m['charge_bdt'], 0)." ({$m['estimated_days']})")
                    ->implode(', ');

                return $isBangla
                    ? "আমাদের অনুমোদিত ডেলিভারি চার্জ ও সময়: {$summary}।"
                    : "Our verified delivery charges & timelines: {$summary}.";
            }
        }

        if ($topic === 'policy' || $topic === 'return_refund') {
            $days = $knowledge['return_refund_policy']['return_window_days'];
            $refundDays = $knowledge['return_refund_policy']['refund_timeline_days'];

            return $isBangla
                ? "আমাদের রিটার্ন ও রিফান্ড নীতিমালা অনুযায়ী পণ্য হাতে পাওয়ার {$days} দিনের মধ্যে রিটার্ন বা এক্সচেঞ্জ করা যায় এবং রিফান্ড প্রসেস হতে {$refundDays} সময় লাগে।"
                : "Under our return & refund policy, eligible items can be returned within {$days} days and refunds are processed within {$refundDays}.";
        }

        if ($topic === 'payment') {
            $methods = implode(', ', $knowledge['payment_methods']['methods'] ?? []);

            return $isBangla
                ? "আপনি {$methods}-এর মাধ্যমে পেমেন্ট করতে পারবেন।"
                : "You can pay using {$methods}.";
        }

        return null;
    }
}
