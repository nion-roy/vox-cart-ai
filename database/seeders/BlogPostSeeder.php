<?php

namespace Database\Seeders;

use App\Models\BlogPost;
use App\Services\BlogPostService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class BlogPostSeeder extends Seeder
{
    public function run(): void
    {
        $posts = [
            [
                'title' => 'How Voice Commerce Makes Online Shopping Faster in Bangla & English',
                'tag' => 'Voice AI',
                'image_url' => 'https://images.unsplash.com/photo-1589254065878-42c9da997008?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Discover how speaking naturally in Bangla, English, or Banglish helps you search, compare specs, and order in seconds.',
                'content' => '<p>Online shopping no longer requires endless scrolling and typing. With VoxCart Voice AI, you can simply hold the mic button and speak naturally in <strong>Bangla, English, or Banglish</strong>.</p><h3>What You Can Do by Voice</h3><ul><li>Search products by budget, brand, or category</li><li>Compare two items side by side</li><li>Add specific variants to your cart and place orders</li></ul>',
            ],
            [
                'title' => 'Top Smartphones Under 50,000 BDT in Bangladesh',
                'tag' => 'Smartphones',
                'image_url' => 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Compare battery life, AMOLED displays, and camera performance across the best mid-range smartphones available today.',
                'content' => '<p>Choosing a smartphone under ৳50,000 comes down to balancing display quality, processor efficiency, and long-term software support.</p><ul><li>Look for at least 120Hz AMOLED panels for smooth scrolling</li><li>Prioritize 5000mAh+ batteries with fast charging</li><li>Check official warranty coverage before checkout</li></ul>',
            ],
            [
                'title' => 'Fast Cash on Delivery & Real-Time Order Tracking Explained',
                'tag' => 'Delivery',
                'image_url' => 'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Learn how VoxCart verifies stock before dispatch and keeps you updated from checkout to doorstep delivery.',
                'content' => '<p>Every order placed on our store goes through real-time stock verification before dispatch. Inside Dhaka orders typically arrive within 1–2 business days, while nationwide deliveries take 2–4 business days.</p><p>You can track every status transition directly from your <strong>My Orders</strong> dashboard or by asking our Voice AI.</p>',
            ],
            [
                'title' => 'Choosing the Right Laptop for Work, Study & Creative Tasks',
                'tag' => 'Laptops',
                'image_url' => 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'A practical checklist covering RAM, SSD storage, OLED displays, and battery endurance for everyday productivity.',
                'content' => '<p>Whether you are a student, developer, or designer, picking the right laptop starts with knowing your workload.</p><ul><li><strong>16GB RAM</strong> is recommended for multitasking and modern browsers</li><li><strong>NVMe SSD</strong> ensures instant boot and app launch times</li><li><strong>OLED or IPS</strong> screens reduce eye strain during long sessions</li></ul>',
            ],
            [
                'title' => 'Active Noise Cancelling Headphones: Are They Worth It?',
                'tag' => 'Audio',
                'image_url' => 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Find out how ANC technology blocks commute noise and improves focus during work, study, and travel.',
                'content' => '<p>Active Noise Cancellation (ANC) uses built-in microphones to counter ambient noise, making it ideal for busy commutes and open offices.</p><p>Pair ANC with multi-device Bluetooth pairing and 30+ hours of battery life for an effortless daily listening experience.</p>',
            ],
            [
                'title' => 'Smartwatch Buying Guide: Health Tracking, Battery & Compatibility',
                'tag' => 'Wearables',
                'image_url' => 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Everything you need to check before buying a smartwatch—from heart-rate sensors to water resistance.',
                'content' => '<p>Modern smartwatches combine fitness tracking, notifications, and call handling right on your wrist.</p><ul><li>Verify compatibility with Android or iOS</li><li>Check 5ATM water resistance if you swim</li><li>Compare AMOLED brightness for outdoor visibility</li></ul>',
            ],
            [
                'title' => 'How to Spot Genuine Official Warranty Electronics Online',
                'tag' => 'Buying Guide',
                'image_url' => 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Protect your purchase by checking verified seller badges, sealed packaging, and official invoice records.',
                'content' => '<p>Always keep your digital invoice after purchase. On VoxCart, every confirmed order generates a printable official invoice with QR verification so your warranty claims remain hassle-free.</p>',
            ],
            [
                'title' => '5 Essential USB-C Hubs & GaN Chargers for Modern Devices',
                'tag' => 'Accessories',
                'image_url' => 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Power your laptop, tablet, and smartphone from a single compact GaN charger and multi-port USB-C hub.',
                'content' => '<p>Gallium Nitride (GaN) chargers deliver up to 100W in a pocket-sized form factor while running cooler than traditional silicon bricks.</p><p>Combine one with a 4K HDMI USB-C hub for a clean, single-cable desk setup.</p>',
            ],
            [
                'title' => 'Smart Home Lighting: Upgrading Your Room with Smart Bulbs',
                'tag' => 'Home & Kitchen',
                'image_url' => 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Control brightness, warm-to-cool color temperatures, and schedules from your phone or voice.',
                'content' => '<p>Smart LED bulbs let you switch between energizing daylight for work and warm ambient tones for relaxing evenings—all while lowering electricity consumption.</p>',
            ],
            [
                'title' => '7-Day Return & Replacement Policy: What You Need to Know',
                'tag' => 'Policy',
                'image_url' => 'https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'A quick breakdown of our transparent return window, eligibility rules, and fast refund timelines.',
                'content' => '<p>If you receive a damaged, defective, or wrong item, you can request a return or replacement within 7 days of delivery. Keep the original packaging and invoice intact for quick inspection.</p>',
            ],
            [
                'title' => 'Comparing bKash, SSLCommerz & Cash on Delivery at Checkout',
                'tag' => 'Payments',
                'image_url' => 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Choose the payment method that fits you best—instant mobile wallet, cards, or pay upon delivery.',
                'content' => '<p>VoxCart supports <strong>Cash on Delivery (COD)</strong>, <strong>bKash</strong>, and <strong>SSLCommerz</strong> (cards &amp; net banking), all protected by server-side price and stock verification.</p>',
            ],
            [
                'title' => 'Building an Ergonomic Work-From-Home Desk on a Budget',
                'tag' => 'Productivity',
                'image_url' => 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Simple upgrades like laptop stands, wireless peripherals, and desk lighting can boost daily comfort.',
                'content' => '<p>Raising your screen to eye level and using an external keyboard reduces neck and wrist strain dramatically during long workdays.</p>',
            ],
            [
                'title' => 'Portable Bluetooth Speakers: Sound Quality vs. Battery Life',
                'tag' => 'Audio',
                'image_url' => 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'What matters most when picking a compact waterproof speaker for indoor rooms and outdoor trips.',
                'content' => '<p>Look for IP67 dust and water resistance, USB-C charging, and balanced bass radiators when shopping for a portable speaker.</p>',
            ],
            [
                'title' => 'Smart Kitchen Appliances That Save Time Every Morning',
                'tag' => 'Home & Kitchen',
                'image_url' => 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'From electric glass kettles to compact coffee makers—practical appliances for busy households.',
                'content' => '<p>Auto shut-off protection, borosilicate glass bodies, and fast-boil heating elements make modern electric kettles safer and faster than stovetop boiling.</p>',
            ],
            [
                'title' => 'How to Save Multiple Delivery Addresses for One-Tap Checkout',
                'tag' => 'Tips',
                'image_url' => 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Store your Home and Office addresses with Division, District, and Thana for effortless ordering.',
                'content' => '<p>Visit <strong>Saved Addresses</strong> in your account dashboard to save your Division, District, and Thana once. At checkout, your default address loads automatically and can be switched in one click.</p>',
            ],
            [
                'title' => 'Understanding Pre-Order Products & Release Dates',
                'tag' => 'Pre-Order',
                'image_url' => 'https://images.unsplash.com/photo-1468495244123-6c6c332eeece?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Reserve upcoming flagship gadgets early before general stock arrives.',
                'content' => '<p>Pre-order items let you lock in upcoming releases ahead of launch day. Check the product badge and release timeline on the product page before confirming.</p>',
            ],
            [
                'title' => 'Gaming Peripherals Guide: Low-Latency Mice & Mechanical Keyboards',
                'tag' => 'Gaming',
                'image_url' => 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Learn about switch types, polling rates, and wireless latency for competitive gaming.',
                'content' => '<p>2.4GHz wireless gaming mice and hot-swappable mechanical keyboards now match wired speeds while keeping your desk clutter-free.</p>',
            ],
            [
                'title' => 'Protecting Your Gadgets During Monsoon & Humid Weather',
                'tag' => 'Care Guide',
                'image_url' => 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Keep laptops, cameras, and audio gear safe from moisture with simple storage habits.',
                'content' => '<p>Use silica gel packs in laptop sleeves, avoid charging wet USB-C ports, and store electronics in dry, ventilated spaces.</p>',
            ],
            [
                'title' => 'Using Voice AI to Compare Two Products Before Buying',
                'tag' => 'Voice AI',
                'image_url' => 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Ask "এই দুইটার মধ্যে কোনটা ভালো?" to get an instant side-by-side comparison from live catalog data.',
                'content' => '<p>Whenever you search for products in Voice AI, you can follow up with <em>"এই দুইটার মধ্যে কোনটা ভালো?"</em> or <em>"Compare these two"</em> to see verified differences in price, rating, and specs.</p>',
            ],
            [
                'title' => 'Gift Ideas for Tech Lovers Under 10,000 BDT',
                'tag' => 'Gift Guide',
                'image_url' => 'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80',
                'excerpt' => 'Thoughtful tech gifts—from wireless earbuds and smartwatches to GaN chargers and speakers.',
                'content' => '<p>You do not need a huge budget for a great tech gift. Compact wireless earbuds, smart bulbs, and fast GaN chargers are practical gifts anyone will use daily.</p>',
            ],
        ];

        foreach ($posts as $index => $item) {
            $slug = Str::slug($item['title']);
            BlogPost::query()->updateOrCreate(
                ['slug' => $slug],
                [
                    'title' => $item['title'],
                    'tag' => $item['tag'],
                    'excerpt' => $item['excerpt'],
                    'content' => $item['content'],
                    'image_url' => $item['image_url'],
                    'is_published' => true,
                    'published_at' => now()->subDays(20 - $index),
                ]
            );
        }

        Cache::forget(BlogPostService::CACHE_KEY);
    }
}
