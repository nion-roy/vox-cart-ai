<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

class WebsitePageService
{
    public const CACHE_KEY = 'website.pages_config';

    public const SLUGS = [
        'about',
        'contact',
        'blog',
        'returns',
        'shipping',
        'terms',
        'privacy',
    ];

    /**
     * @return array<string, array<string, mixed>>
     */
    public function getAllPages(): array
    {
        return Cache::remember(self::CACHE_KEY, 300, function (): array {
            $defaults = $this->defaultPages();

            $rows = Setting::query()
                ->public()
                ->where('group', 'website_pages')
                ->pluck('value', 'key');

            foreach (self::SLUGS as $slug) {
                $key = "page_{$slug}";
                if (! empty($rows[$key])) {
                    $decoded = json_decode((string) $rows[$key], true);
                    if (is_array($decoded)) {
                        $defaults[$slug] = array_merge($defaults[$slug], $decoded);
                    }
                }
            }

            return $defaults;
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function getPage(string $slug): array
    {
        $all = $this->getAllPages();

        return $all[$slug] ?? $this->defaultPages()['about'];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function savePage(string $slug, array $payload): void
    {
        Setting::query()->updateOrCreate(
            ['key' => "page_{$slug}"],
            [
                'group' => 'website_pages',
                'value' => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'type' => 'json',
                'is_public' => true,
            ]
        );

        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @return array<string, array<string, mixed>>
     */
    public function defaultPages(): array
    {
        $appName = config('app.name', 'VoxCart AI');

        return [
            'about' => [
                'slug' => 'about',
                'title' => "About {$appName}",
                'subtitle' => 'AI voice-first e-commerce platform built for fast, natural shopping in Bangla, English, and Banglish.',
                'content' => "{$appName} combines verified product inventory, transparent pricing, and voice-assisted discovery so you can search, compare, and order in seconds.\n\nOur mission is to make online shopping effortless across Bangladesh with real-time stock accuracy, fast Cash on Delivery, and secure online payments.",
            ],
            'contact' => [
                'slug' => 'contact',
                'title' => 'Contact Us',
                'subtitle' => 'Have questions about an order, product availability, or delivery? Reach our support team directly.',
                'content' => 'Our customer support team is available every day from 9:00 AM to 10:00 PM (BST) via Phone, WhatsApp, Messenger, and Email.',
                'support_email' => 'support@voxcart.ai',
            ],
            'blog' => [
                'slug' => 'blog',
                'title' => 'Store Blog & Guides',
                'subtitle' => 'Product guides, shopping tips, and platform updates.',
                'content' => '',
                'posts' => [
                    [
                        'id' => 1,
                        'title' => 'How Voice Commerce Makes Online Shopping Faster in Bangla & English',
                        'excerpt' => 'Discover how speaking naturally to search, compare specs, and add items to your cart saves time on mobile and desktop.',
                        'date' => 'December 2026',
                        'tag' => 'Voice AI',
                    ],
                    [
                        'id' => 2,
                        'title' => 'Tips for Choosing the Right Smartphone & Accessories for Your Budget',
                        'excerpt' => 'Use our price range filter, availability check, and side-by-side quick view to pick the best value device.',
                        'date' => 'December 2026',
                        'tag' => 'Buying Guide',
                    ],
                    [
                        'id' => 3,
                        'title' => 'Fast Cash on Delivery & Real-Time Order Tracking Explained',
                        'excerpt' => 'Learn how we verify stock before dispatch and keep you updated at every step from checkout to doorstep delivery.',
                        'date' => 'December 2026',
                        'tag' => 'Delivery',
                    ],
                ],
            ],
            'returns' => [
                'slug' => 'returns',
                'title' => 'Returns & Refunds Policy',
                'subtitle' => 'Hassle-free 7-day return & replacement policy for eligible items.',
                'content' => "1. Eligibility: Unused items in original packaging with tags and invoice can be returned within 7 days of delivery if damaged, defective, or incorrect.\n\n2. Inspection & Replacement: Once our team receives and inspects the returned item, we process a replacement or refund.\n\n3. Refund Timeline: Approved refunds are issued within 5–7 working days via your original payment method or mobile wallet.",
            ],
            'shipping' => [
                'slug' => 'shipping',
                'title' => 'Shipping & Delivery Policy',
                'subtitle' => 'Fast nationwide delivery across Dhaka and all districts of Bangladesh.',
                'content' => "1. Inside Dhaka: Express delivery typically within 1–2 business days.\n\n2. Outside Dhaka: Standard courier delivery typically within 2–4 business days depending on your district and thana.\n\n3. Order Tracking: Once dispatched, you can track your parcel status and courier tracking number from your My Orders dashboard.",
            ],
            'terms' => [
                'slug' => 'terms',
                'title' => 'Terms & Conditions',
                'subtitle' => 'Please review these terms carefully before placing an order on our store.',
                'content' => "1. Order Acceptance: All orders are subject to product availability and server-side price/stock verification.\n\n2. Pricing & Payments: Prices are displayed in BDT (৳). We accept Cash on Delivery (COD), bKash, and SSLCommerz.\n\n3. Cancellations: Pending or confirmed orders can be cancelled from your My Orders page before dispatch.",
            ],
            'privacy' => [
                'slug' => 'privacy',
                'title' => 'Privacy Policy',
                'subtitle' => 'How we collect, protect, and use your personal and order information.',
                'content' => "1. Information We Collect: Name, phone number, email address, and delivery address solely to process and deliver your orders.\n\n2. Voice AI Privacy: Voice inputs are used strictly to assist with product search, cart management, and order support.\n\n3. Data Protection: We never sell or share your personal information with unauthorized third parties.",
            ],
        ];
    }
}
