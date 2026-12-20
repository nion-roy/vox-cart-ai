<?php

namespace App\Services;

use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

class HomeHeaderService
{
    public const CACHE_KEY = 'home.header_config';

    /**
     * Retrieve the dynamic Home page hero slides & promo cards from settings,
     * falling back to curated defaults when not yet customized in the database.
     *
     * @return array{
     *     slides: list<array{
     *         badge: string,
     *         title: string,
     *         subtitle: string,
     *         ctaLabel: string,
     *         ctaHref: string,
     *         secondaryVoice: bool,
     *         gradient: string,
     *         productSource: string
     *     }>,
     *     promo_cards: array{
     *         voice: array{badge: string, title: string, subtitle: string},
     *         deals: array{badge: string, title: string, href: string, highlights: list<string>}
     *     }
     * }
     */
    public function getHeroConfig(): array
    {
        return Cache::remember(self::CACHE_KEY, 300, function (): array {
            $defaults = $this->defaultConfig();

            $rows = Setting::query()
                ->public()
                ->where('group', 'home_header')
                ->whereIn('key', ['home_hero_slides', 'home_promo_cards'])
                ->pluck('value', 'key');

            $slides = $defaults['slides'];
            if (! empty($rows['home_hero_slides'])) {
                $decoded = json_decode((string) $rows['home_hero_slides'], true);
                if (is_array($decoded) && $decoded !== []) {
                    $slides = array_values(array_map(fn (array $s) => [
                        'badge' => (string) ($s['badge'] ?? ''),
                        'title' => (string) ($s['title'] ?? ''),
                        'subtitle' => (string) ($s['subtitle'] ?? ''),
                        'ctaLabel' => (string) ($s['ctaLabel'] ?? 'Browse Catalog'),
                        'ctaHref' => (string) ($s['ctaHref'] ?? '/products'),
                        'secondaryVoice' => (bool) ($s['secondaryVoice'] ?? false),
                        'gradient' => (string) ($s['gradient'] ?? 'from-emerald-950 via-[#06231d] to-teal-900'),
                        'productSource' => (string) ($s['productSource'] ?? 'featured'),
                    ], $decoded));
                }
            }

            $promoCards = $defaults['promo_cards'];
            if (! empty($rows['home_promo_cards'])) {
                $decodedPromo = json_decode((string) $rows['home_promo_cards'], true);
                if (is_array($decodedPromo)) {
                    if (is_array($decodedPromo['voice'] ?? null)) {
                        $promoCards['voice'] = array_merge($promoCards['voice'], $decodedPromo['voice']);
                    }
                    if (is_array($decodedPromo['deals'] ?? null)) {
                        $promoCards['deals'] = array_merge($promoCards['deals'], $decodedPromo['deals']);
                    }
                }
            }

            return [
                'slides' => $slides,
                'promo_cards' => $promoCards,
            ];
        });
    }

    /**
     * Persist Home Hero slides and promo cards into public settings and clear cache.
     *
     * @param  list<array<string, mixed>>  $slides
     * @param  array<string, mixed>  $promoCards
     */
    public function saveHeroConfig(array $slides, array $promoCards): void
    {
        Setting::query()->updateOrCreate(
            ['key' => 'home_hero_slides'],
            [
                'group' => 'home_header',
                'value' => json_encode(array_values($slides), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'type' => 'json',
                'is_public' => true,
            ]
        );

        Setting::query()->updateOrCreate(
            ['key' => 'home_promo_cards'],
            [
                'group' => 'home_header',
                'value' => json_encode($promoCards, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'type' => 'json',
                'is_public' => true,
            ]
        );

        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @return array<string, mixed>
     */
    public function defaultConfig(): array
    {
        return [
            'slides' => [
                [
                    'badge' => 'Bangla & English Voice Commerce',
                    'title' => 'Shop naturally with your voice or browse with precision.',
                    'subtitle' => 'Ask VoxCart AI to find phones under ৳50,000, compare specs, add items to cart, and track orders.',
                    'ctaLabel' => 'Browse Catalog',
                    'ctaHref' => '/products',
                    'secondaryVoice' => true,
                    'gradient' => 'from-emerald-950 via-[#06231d] to-teal-900',
                    'productSource' => 'featured',
                ],
                [
                    'badge' => 'Featured Collection',
                    'title' => 'Top-Rated Products & Exclusive Deals.',
                    'subtitle' => 'Discover verified products with fast Cash on Delivery & secure online payments across Bangladesh.',
                    'ctaLabel' => 'Shop Featured',
                    'ctaHref' => '/products?featured=1',
                    'secondaryVoice' => false,
                    'gradient' => 'from-slate-900 via-indigo-950 to-slate-900',
                    'productSource' => 'trending',
                ],
                [
                    'badge' => 'Just Landed',
                    'title' => 'Fresh New Arrivals Ready to Ship.',
                    'subtitle' => 'Explore the latest gadgets, accessories, and daily essentials with real-time stock availability.',
                    'ctaLabel' => 'See Newest',
                    'ctaHref' => '/products?sort=newest',
                    'secondaryVoice' => false,
                    'gradient' => 'from-zinc-900 via-neutral-800 to-zinc-900',
                    'productSource' => 'new_arrivals',
                ],
            ],
            'promo_cards' => [
                'voice' => [
                    'mode' => 'text',
                    'mediaUrl' => '',
                    'badge' => 'EN / বাংলা',
                    'title' => 'Voice AI Assistant',
                    'subtitle' => '“আমার অর্ডারটা এখন কোথায় আছে?” — Shop & track by voice.',
                ],
                'deals' => [
                    'mode' => 'text',
                    'mediaUrl' => '',
                    'badge' => 'Hot Deals',
                    'title' => 'Featured & Fast COD',
                    'href' => '/products?featured=1',
                    'highlights' => ['Verified', 'Fast Delivery'],
                ],
            ],
        ];
    }
}
