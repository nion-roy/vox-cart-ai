<?php

namespace Database\Seeders;

use App\Models\LandingPage;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;

class LandingPageSeeder extends Seeder
{
    public function run(): void
    {
        $slug = 'promise-perfume';

        LandingPage::query()->updateOrCreate(
            ['slug' => $slug],
            [
                'title' => 'Promise Perfume | প্রিমিয়াম লাক্সারি লং লাস্টিং পারফিউম',
                'meta_description' => 'ফরাসি ফর্মুলেশনে তৈরি এক্সক্লুসিভ লাক্সারি লং-লাস্টিং পারফিউম — বডিতে ৬+ ঘণ্টা ও কাপড়ে ১২+ ঘণ্টা স্থায়ী সুবাস।',
                'is_published' => true,
                'sections' => [
                    [
                        'id' => 'demo-brand-header',
                        'type' => 'brand_header',
                        'data' => [
                            'iconText' => '✨',
                            'brandName' => 'Promise Perfume',
                            'tagline' => 'ফরাসি ফর্মুলেশনে তৈরি এক্সক্লুসিভ লাক্সারি লং-লাস্টিং পারফিউম',
                            'badge1' => '⚡ ফ্রি ডেলিভারি',
                            'badge2' => '🛡️ ১২+ ঘণ্টা স্থায়ী',
                            'bgColor' => '#1a1a2e',
                            'accentColor' => '#d4af37',
                        ],
                    ],
                    [
                        'id' => 'demo-video-hero',
                        'type' => 'video_hero',
                        'data' => [
                            'title' => 'অভিজাত ব্যক্তিত্ব ও রাজকীয় আভিজাত্যের প্রতীক — Promise Signature Perfume!',
                            'subtitle' => 'বডিতে ৬+ ঘণ্টা ও কাপড়ে ১২+ ঘণ্টারও বেশি স্থায়ী সুবাস — যা ভিড়ের মাঝেও আপনাকে রাখবে আকর্ষণীয় ও অনন্য।',
                            'videoUrl' => 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&controls=1&rel=0',
                            'priceTitle' => 'সিগনেচার ৩-ইন-১ কম্বো প্যাক অফার মূল্য:',
                            'priceLabel' => '৳২,২৫০/-',
                            'oldPriceLabel' => '৳২,৯৫০',
                            'callPhone' => '01906198503',
                            'whatsappPhone' => '8801906198503',
                            'ctaLabel' => '🛒 ক্যাশ অন ডেলিভারিতে অর্ডার করুন',
                            'trustItems' => [
                                '📦 পণ্য দেখে পেমেন্ট',
                                '🚚 কম্বোতে ফ্রি ডেলিভারি',
                                '💎 EDP Plus গ্রেড',
                                '🔄 অপছন্দে সাথে সাথে ফেরত',
                            ],
                            'bgColor' => '#1a1a2e',
                            'accentColor' => '#d4af37',
                        ],
                    ],
                    [
                        'id' => 'demo-features',
                        'type' => 'features',
                        'data' => [
                            'heading' => 'কেন প্রমিস পারফিউম অন্যদের চেয়ে সম্পূর্ণ আলাদা?',
                            'items' => [
                                ['title' => '২৪ ঘণ্টার বেশি স্থায়ী লং-লাস্টিং সুবাস', 'description' => 'সারাদিন সতেজ ও আকর্ষণীয় সুবাস'],
                                ['title' => 'ফ্রান্স এর অরিজিনাল এসেনশিয়াল ফ্র্যাগ্রেন্স অয়েল', 'description' => 'প্রিমিয়াম ফরাসি ফর্মুলেশন'],
                                ['title' => 'দূর থেকেই পাওয়া যায় আকর্ষণীয় মিষ্টি ঘ্রাণ', 'description' => 'ভিড়ের মাঝেও আলাদা উপস্থিতি'],
                                ['title' => 'কাপড়ে কোনো ধরনের দাগ বা হলদে ভাব ফেলবে না', 'description' => 'যেকোনো পোশাকে নিরাপদ'],
                                ['title' => 'ত্বকের জন্য শতভাগ নিরাপদ ও অ্যালার্জি মুক্ত', 'description' => 'ডেইলি ইউজের জন্য উপযুক্ত'],
                                ['title' => 'উচ্চমাত্রার EDP Plus কনসেন্ট্রেটেড পারফিউম গ্রেড', 'description' => 'লাক্সারি ক্রিম্প ক্যাপ ও হেভি গ্লাস বটল'],
                            ],
                            'paddingY' => 'normal',
                            'textAlign' => 'left',
                            'borderRadius' => '2xl',
                        ],
                    ],
                    [
                        'id' => 'demo-package-order',
                        'type' => 'package_order',
                        'data' => [
                            'heading' => 'অর্ডার করতে নিচের তথ্য দিন',
                            'subheading' => 'পণ্য হাতে পেয়ে চেক করে সম্পূর্ণ মূল্য ডেলিভারিম্যানকে পরিশোধ করবেন',
                            'submitLabel' => 'অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)',
                            'accentColor' => '#d4af37',
                            'primaryColor' => '#1a1a2e',
                            'packages' => [
                                [
                                    'id' => 'combo-3in1',
                                    'badge' => 'সেরা ডিল (ফ্রি ডেলিভারি) 🔥',
                                    'title' => '৩-ইন-১ লাক্সারি কম্বো',
                                    'accord' => '🌲 উডি + 🍓 সুইট + 🌊 অ্যাকোয়াটিক',
                                    'subtitle' => '৩টি ৫০ml প্রিমিয়াম বটল',
                                    'price' => 2250,
                                    'oldPrice' => 2950,
                                    'imageUrl' => 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=150&q=80',
                                    'freeDelivery' => true,
                                ],
                                [
                                    'id' => 'dark-forest',
                                    'title' => 'ডার্ক ফরেস্ট',
                                    'accord' => '🌲 উডি, স্পাইসি ও স্মোকি একর্ড',
                                    'subtitle' => '৫০ml বটল (গম্ভীর ও অভিজাত)',
                                    'price' => 850,
                                    'oldPrice' => 1050,
                                    'imageUrl' => 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=150&q=80',
                                    'freeDelivery' => false,
                                ],
                                [
                                    'id' => 'red-secret',
                                    'title' => 'রেড সিক্রেট',
                                    'accord' => '🍓 সুইট ফ্রুটি, ভ্যানিলা ও অ্যাম্বার',
                                    'subtitle' => '৫০ml বটল (আকর্ষণীয় ও লাস্যময়ী)',
                                    'price' => 850,
                                    'oldPrice' => 1050,
                                    'imageUrl' => 'https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=150&q=80',
                                    'freeDelivery' => false,
                                ],
                                [
                                    'id' => 'marion-blue',
                                    'title' => 'ম্যারিওন ব্লু',
                                    'accord' => '🌊 ফ্রেশ ওশানিক ও সাইট্রাস একর্ড',
                                    'subtitle' => '৫০ml বটল (সতেজ ও রিফ্রেশিং)',
                                    'price' => 850,
                                    'oldPrice' => 1050,
                                    'imageUrl' => 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=150&q=80',
                                    'freeDelivery' => false,
                                ],
                            ],
                            'deliveryZones' => [
                                ['label' => 'ঢাকার ভেতরে', 'charge' => 70, 'days' => 3],
                                ['label' => 'সাব-আরবান', 'charge' => 100, 'days' => 3],
                                ['label' => 'ঢাকার বাইরে', 'charge' => 130, 'days' => 7],
                            ],
                        ],
                    ],
                ],
            ]
        );

        Cache::forget("landing_page.{$slug}");
    }
}
