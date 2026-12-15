<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\StockMovement;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            // 1. Real Categories (8)
            $categories = [
                [
                    'name' => 'Smartphones',
                    'slug' => 'smartphones',
                    'description' => 'Latest flagship and mid-range 5G smartphones from top global brands.',
                    'image_url' => 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 1,
                    'is_featured' => true,
                    'is_active' => true,
                ],
                [
                    'name' => 'Laptops & Computers',
                    'slug' => 'laptops-computers',
                    'description' => 'Ultrabooks, gaming laptops, and productivity workstations.',
                    'image_url' => 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 2,
                    'is_featured' => true,
                    'is_active' => true,
                ],
                [
                    'name' => 'Audio & Headphones',
                    'slug' => 'audio-headphones',
                    'description' => 'Noise-cancelling headphones, TWS earbuds, and Bluetooth speakers.',
                    'image_url' => 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 3,
                    'is_featured' => true,
                    'is_active' => true,
                ],
                [
                    'name' => 'Smartwatches & Wearables',
                    'slug' => 'smartwatches-wearables',
                    'description' => 'Fitness trackers and premium smartwatches for daily health monitoring.',
                    'image_url' => 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 4,
                    'is_featured' => true,
                    'is_active' => true,
                ],
                [
                    'name' => 'Home & Kitchen',
                    'slug' => 'home-kitchen',
                    'description' => 'Smart home appliances, air fryers, purifiers, and coffee makers.',
                    'image_url' => 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 5,
                    'is_featured' => true,
                    'is_active' => true,
                ],
                [
                    'name' => 'Gaming & Accessories',
                    'slug' => 'gaming-accessories',
                    'description' => 'Mechanical keyboards, gaming mice, controllers, and studio webcams.',
                    'image_url' => 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 6,
                    'is_featured' => false,
                    'is_active' => true,
                ],
                [
                    'name' => 'Fashion & Apparel',
                    'slug' => 'fashion-apparel',
                    'description' => 'Everyday sportswear, hoodies, and breathable cotton essentials.',
                    'image_url' => 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 7,
                    'is_featured' => false,
                    'is_active' => true,
                ],
                [
                    'name' => 'Footwear & Sneakers',
                    'slug' => 'footwear-sneakers',
                    'description' => 'Running shoes, lifestyle sneakers, and everyday athletic footwear.',
                    'image_url' => 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80',
                    'sort_order' => 8,
                    'is_featured' => true,
                    'is_active' => true,
                ],
            ];

            $catMap = [];
            foreach ($categories as $cat) {
                $catMap[$cat['slug']] = Category::query()->updateOrCreate(['slug' => $cat['slug']], $cat);
            }

            // 2. Real Brands (10)
            $brands = [
                [
                    'name' => 'Samsung',
                    'slug' => 'samsung',
                    'description' => 'Global leader in smartphones, tablets, SSDs, and smart appliances.',
                    'logo_url' => 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Apple',
                    'slug' => 'apple',
                    'description' => 'iPhone, MacBook, Apple Watch, AirPods, and MagSafe ecosystem.',
                    'logo_url' => 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Sony',
                    'slug' => 'sony',
                    'description' => 'Industry-leading audio headphones, PlayStation, and imaging tech.',
                    'logo_url' => 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Xiaomi',
                    'slug' => 'xiaomi',
                    'description' => 'High-value smartphones, smart bands, and connected home devices.',
                    'logo_url' => 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'ASUS',
                    'slug' => 'asus',
                    'description' => 'ROG gaming laptops, VivoBook ultrabooks, and PC peripherals.',
                    'logo_url' => 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Anker',
                    'slug' => 'anker',
                    'description' => 'GaN fast chargers, power banks, and Soundcore audio.',
                    'logo_url' => 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Logitech',
                    'slug' => 'logitech',
                    'description' => 'Precision mice, mechanical keyboards, headsets, and webcams.',
                    'logo_url' => 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Philips',
                    'slug' => 'philips',
                    'description' => 'Smart lighting, air fryers, espresso machines, and home care.',
                    'logo_url' => 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Nike',
                    'slug' => 'nike',
                    'description' => 'Athletic footwear, Dri-FIT apparel, and lifestyle sneakers.',
                    'logo_url' => 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
                [
                    'name' => 'Adidas',
                    'slug' => 'adidas',
                    'description' => 'Performance running shoes, hoodies, and sportswear.',
                    'logo_url' => 'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=300&q=80',
                    'is_active' => true,
                ],
            ];

            $brandMap = [];
            foreach ($brands as $brand) {
                $brandMap[$brand['slug']] = Brand::query()->updateOrCreate(['slug' => $brand['slug']], $brand);
            }

            $barcodeSeq = 880100000100;

            // 3. 20 Real Single Products
            $singleProducts = [
                [
                    'category' => 'audio-headphones',
                    'brand' => 'sony',
                    'name' => 'Sony WH-1000XM5 Wireless ANC Headphones',
                    'slug' => 'sony-wh-1000xm5-wireless-anc',
                    'sku' => 'SNY-XM5-BLK',
                    'short_description' => 'Industry-leading Active Noise Cancellation with 30-hour battery life.',
                    'description' => 'Dual processors control 8 microphones for unprecedented noise cancellation and crystal-clear hands-free calls.',
                    'specifications' => ['Driver' => '30mm', 'Battery' => '30 Hours', 'Charging' => 'USB-C PD', 'Bluetooth' => '5.2'],
                    'price' => 41500.00,
                    'sale_price' => 37900.00,
                    'cost_price' => 31500.00,
                    'stock' => 28,
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'anker',
                    'name' => 'Anker Soundcore Motion+ Bluetooth Speaker',
                    'slug' => 'anker-soundcore-motion-plus',
                    'sku' => 'ANK-MOT-PLS',
                    'short_description' => '30W Hi-Res wireless speaker with Qualcomm aptX and IPX7 waterproofing.',
                    'description' => 'Ultra-wide frequency range from 50Hz to 40kHz paired with customizable EQ via the Soundcore app.',
                    'specifications' => ['Output' => '30W', 'Waterproof' => 'IPX7', 'Battery' => '12 Hours'],
                    'price' => 11900.00,
                    'sale_price' => 10490.00,
                    'cost_price' => 8200.00,
                    'stock' => 35,
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'gaming-accessories',
                    'brand' => 'logitech',
                    'name' => 'Logitech MX Master 3S Wireless Mouse',
                    'slug' => 'logitech-mx-master-3s',
                    'sku' => 'LOG-MXM-3S',
                    'short_description' => '8000 DPI quiet-click productivity mouse with MagSpeed electromagnetic scroll.',
                    'description' => 'Ergonomic sculpted silhouette with multi-device Flow control across up to 3 computers.',
                    'specifications' => ['DPI' => '8000', 'Connectivity' => 'Bluetooth / Logi Bolt', 'Battery' => '70 Days'],
                    'price' => 12500.00,
                    'sale_price' => 11400.00,
                    'cost_price' => 9100.00,
                    'stock' => 40,
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1527814050087-3793815479db?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'gaming-accessories',
                    'brand' => 'logitech',
                    'name' => 'Logitech G Pro X Superlight 2 Gaming Mouse',
                    'slug' => 'logitech-g-pro-x-superlight-2',
                    'sku' => 'LOG-GPX-SL2',
                    'short_description' => '60g ultra-lightweight esports mouse with HERO 2 32K sensor.',
                    'description' => 'Lightforce hybrid optical-mechanical switches and 95-hour battery life for competitive play.',
                    'specifications' => ['Weight' => '60g', 'Sensor' => 'HERO 2 32000 DPI', 'Polling' => '4000Hz'],
                    'price' => 18500.00,
                    'sale_price' => 16900.00,
                    'cost_price' => 13800.00,
                    'stock' => 18,
                    'is_featured' => true,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'gaming-accessories',
                    'brand' => 'asus',
                    'name' => 'ASUS ROG Strix Scope II 96 Wireless Keyboard',
                    'slug' => 'asus-rog-strix-scope-ii-96',
                    'sku' => 'ASU-ROG-SC2',
                    'short_description' => 'Compact 96% hot-swappable mechanical gaming keyboard with tri-mode wireless.',
                    'description' => 'Pre-lubed ROG NX Snow switches, sound-dampening foam, and PBT keycaps.',
                    'specifications' => ['Layout' => '96%', 'Switches' => 'ROG NX Snow', 'Connectivity' => '2.4GHz / BT / USB-C'],
                    'price' => 19500.00,
                    'sale_price' => 17900.00,
                    'cost_price' => 14500.00,
                    'stock' => 14,
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'home-kitchen',
                    'brand' => 'philips',
                    'name' => 'Philips Essential Air Fryer HD9252/90',
                    'slug' => 'philips-essential-air-fryer-hd9252',
                    'sku' => 'PHL-AF-9252',
                    'short_description' => '4.1L Rapid Air technology digital air fryer for up to 90% less fat.',
                    'description' => 'Touchscreen with 7 presets, keep-warm function, and dishwasher-safe QuickClean basket.',
                    'specifications' => ['Capacity' => '4.1 Liters', 'Power' => '1400W', 'Presets' => '7 Touch Presets'],
                    'price' => 14900.00,
                    'sale_price' => 13200.00,
                    'cost_price' => 10200.00,
                    'stock' => 22,
                    'is_featured' => true,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'home-kitchen',
                    'brand' => 'xiaomi',
                    'name' => 'Xiaomi Smart Air Purifier 4 Compact',
                    'slug' => 'xiaomi-smart-air-purifier-4-compact',
                    'sku' => 'XIA-AIR-P4C',
                    'short_description' => 'True HEPA filtration removing 99.97% of 0.3μm airborne particles.',
                    'description' => 'Whisper-quiet 20dB sleep mode, PM2.5 sensor, and Mi Home app remote control.',
                    'specifications' => ['Coverage' => 'Up to 48 m²', 'CADR' => '230 m³/h', 'Noise' => '20 dB'],
                    'price' => 13500.00,
                    'sale_price' => 11900.00,
                    'cost_price' => 9200.00,
                    'stock' => 19,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'samsung',
                    'name' => 'Samsung T7 Shield 1TB Portable SSD',
                    'slug' => 'samsung-t7-shield-1tb-ssd',
                    'sku' => 'SAM-T7S-1TB',
                    'short_description' => 'Rugged IP65 water & dust resistant external NVMe SSD up to 1050 MB/s.',
                    'description' => 'Drop-resistant up to 3 meters with USB 3.2 Gen 2 Type-C cable included.',
                    'specifications' => ['Capacity' => '1TB', 'Read Speed' => '1050 MB/s', 'Protection' => 'IP65'],
                    'price' => 14500.00,
                    'sale_price' => 12900.00,
                    'cost_price' => 10400.00,
                    'stock' => 32,
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'anker',
                    'name' => 'Anker 737 Power Bank (PowerCore 24K) 140W',
                    'slug' => 'anker-737-power-bank-140w',
                    'sku' => 'ANK-737-24K',
                    'short_description' => '24,000mAh bidirectional PD 3.1 laptop & phone power bank with smart display.',
                    'description' => 'Charges a MacBook Pro 16" to 50% in 40 minutes with real-time wattage readout.',
                    'specifications' => ['Capacity' => '24,000mAh', 'Max Output' => '140W PD 3.1', 'Ports' => '2x USB-C, 1x USB-A'],
                    'price' => 15900.00,
                    'sale_price' => 14200.00,
                    'cost_price' => 11200.00,
                    'stock' => 26,
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'gaming-accessories',
                    'brand' => 'sony',
                    'name' => 'Sony DualSense Wireless Controller PS5',
                    'slug' => 'sony-dualsense-wireless-controller',
                    'sku' => 'SNY-PS5-CTRL',
                    'short_description' => 'Haptic feedback, adaptive triggers, and built-in microphone for PS5 & PC.',
                    'description' => 'Feel physically responsive feedback to your in-game actions with dynamic trigger tension.',
                    'specifications' => ['Compatibility' => 'PS5 / PC / Mobile', 'Charging' => 'USB-C', 'Audio' => '3.5mm Jack'],
                    'price' => 8900.00,
                    'sale_price' => 7990.00,
                    'cost_price' => 6300.00,
                    'stock' => 45,
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'gaming-accessories',
                    'brand' => 'logitech',
                    'name' => 'Logitech C920s Pro HD 1080p Webcam',
                    'slug' => 'logitech-c920s-pro-hd-webcam',
                    'sku' => 'LOG-C920S-HD',
                    'short_description' => 'Full HD 1080p streaming webcam with privacy shutter and dual stereo mics.',
                    'description' => 'Glass lens with autofocus and automatic HD light correction for sharp video calls.',
                    'specifications' => ['Resolution' => '1080p / 30fps', 'FOV' => '78°', 'Shutter' => 'Included'],
                    'price' => 8400.00,
                    'sale_price' => 7600.00,
                    'cost_price' => 5900.00,
                    'stock' => 30,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartwatches-wearables',
                    'brand' => 'xiaomi',
                    'name' => 'Xiaomi Smart Band 8 Pro Global Edition',
                    'slug' => 'xiaomi-smart-band-8-pro',
                    'sku' => 'XIA-BND-8PRO',
                    'short_description' => '1.74" AMOLED 60Hz display with built-in GNSS GPS and 14-day battery.',
                    'description' => '150+ sports modes, 5ATM water resistance, and continuous SpO2 & heart rate tracking.',
                    'specifications' => ['Display' => '1.74" AMOLED', 'GPS' => 'Built-in GNSS', 'Battery' => '14 Days'],
                    'price' => 7800.00,
                    'sale_price' => 6990.00,
                    'cost_price' => 5400.00,
                    'stock' => 38,
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'home-kitchen',
                    'brand' => 'philips',
                    'name' => 'Philips Series 2200 Automatic Espresso Machine',
                    'slug' => 'philips-series-2200-espresso-machine',
                    'sku' => 'PHL-ESP-2220',
                    'short_description' => 'Fresh-bean ceramic grinder espresso maker with classic milk frother.',
                    'description' => 'Intuitive touch display for Espresso and Coffee with AquaClean filter support.',
                    'specifications' => ['Grinder' => '12-Step Ceramic', 'Pressure' => '15 Bar', 'Tank' => '1.8L'],
                    'price' => 48500.00,
                    'sale_price' => 44900.00,
                    'cost_price' => 35500.00,
                    'stock' => 9,
                    'is_featured' => true,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'apple',
                    'name' => 'Apple AirTag 4-Pack Item Finder',
                    'slug' => 'apple-airtag-4-pack',
                    'sku' => 'APL-ATG-4PK',
                    'short_description' => 'Precision Finding with Ultra Wideband U1 chip on the Find My network.',
                    'description' => 'IP67 water-resistant trackers for keys, luggage, and backpacks with user-replaceable CR2032 battery.',
                    'specifications' => ['Pack' => '4 Units', 'Chip' => 'Apple U1', 'Waterproof' => 'IP67'],
                    'price' => 13500.00,
                    'sale_price' => 12400.00,
                    'cost_price' => 10100.00,
                    'stock' => 24,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'apple',
                    'name' => 'Apple MagSafe Charger 15W (USB-C)',
                    'slug' => 'apple-magsafe-charger-15w',
                    'sku' => 'APL-MAG-15W',
                    'short_description' => 'Magnetic snap-on fast wireless charging up to 15W for iPhone.',
                    'description' => 'Perfectly aligned magnets attach to iPhone 12 through iPhone 16 series and AirPods.',
                    'specifications' => ['Output' => '15W Wireless', 'Cable' => '1m USB-C', 'Standard' => 'Qi2 / MagSafe'],
                    'price' => 5200.00,
                    'sale_price' => 4690.00,
                    'cost_price' => 3600.00,
                    'stock' => 50,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'samsung',
                    'name' => 'Samsung 45W PD Super Fast Charger 2.0',
                    'slug' => 'samsung-45w-pd-fast-charger',
                    'sku' => 'SAM-CHG-45W',
                    'short_description' => 'Official 45W USB-C Power Delivery adapter with 5A Type-C to Type-C cable.',
                    'description' => 'Designed for Galaxy S24 Ultra, Tab S9, and USB-C laptops with PPS support.',
                    'specifications' => ['Output' => '45W Super Fast 2.0', 'Cable' => '1.8m 5A USB-C', 'Safety' => 'Over-current Guard'],
                    'price' => 3800.00,
                    'sale_price' => 3290.00,
                    'cost_price' => 2350.00,
                    'stock' => 65,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'anker',
                    'name' => 'Anker Prime 100W GaN 3-Port Fast Charger',
                    'slug' => 'anker-prime-100w-gan-charger',
                    'sku' => 'ANK-PRM-100W',
                    'short_description' => 'Ultra-compact foldable 100W GaN wall charger with 2x USB-C & 1x USB-A.',
                    'description' => 'ActiveShield 2.0 monitors temperature 3 million times a day for safe high-speed charging.',
                    'specifications' => ['Power' => '100W Total', 'Ports' => '2x USB-C + 1x USB-A', 'Tech' => 'GaNPrime'],
                    'price' => 8900.00,
                    'sale_price' => 7990.00,
                    'cost_price' => 6100.00,
                    'stock' => 29,
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'sony',
                    'name' => 'Sony SRS-XB100 Portable Bluetooth Speaker',
                    'slug' => 'sony-srs-xb100-portable-speaker',
                    'sku' => 'SNY-XB100-BLK',
                    'short_description' => 'Compact IP67 waterproof & dustproof speaker with Sound Diffusion Processor.',
                    'description' => '16 hours of battery life, multiway strap, and echo-cancelling mic for clear calls.',
                    'specifications' => ['Battery' => '16 Hours', 'Rating' => 'IP67', 'Port' => 'USB-C'],
                    'price' => 6200.00,
                    'sale_price' => 5490.00,
                    'cost_price' => 4100.00,
                    'stock' => 42,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'home-kitchen',
                    'brand' => 'xiaomi',
                    'name' => 'Xiaomi Electric Glass Kettle 1.7L',
                    'slug' => 'xiaomi-electric-glass-kettle-17l',
                    'sku' => 'XIA-KTL-17L',
                    'short_description' => '2200W rapid boil borosilicate glass kettle with 304 stainless steel base.',
                    'description' => 'LED boiling indicator, automatic shut-off, and boil-dry protection.',
                    'specifications' => ['Capacity' => '1.7L', 'Power' => '2200W', 'Body' => 'Borosilicate Glass'],
                    'price' => 3600.00,
                    'sale_price' => 3190.00,
                    'cost_price' => 2250.00,
                    'stock' => 36,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'anker',
                    'name' => 'Anker 555 USB-C 8-in-1 10Gbps Hub',
                    'slug' => 'anker-555-usbc-8in1-hub',
                    'sku' => 'ANK-HUB-555',
                    'short_description' => '4K 60Hz HDMI, 100W PD pass-through, Gigabit Ethernet, and SD/microSD slots.',
                    'description' => 'High-speed 10Gbps data transfer for MacBook, Windows laptops, and iPad Pro.',
                    'specifications' => ['HDMI' => '4K @ 60Hz', 'Power Delivery' => '100W In / 85W Out', 'Data' => '10Gbps'],
                    'price' => 7500.00,
                    'sale_price' => 6790.00,
                    'cost_price' => 4950.00,
                    'stock' => 31,
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=800&q=80',
                ],
            ];

            foreach ($singleProducts as $item) {
                $barcode = (string) (++$barcodeSeq);

                $product = Product::query()->updateOrCreate(
                    ['slug' => $item['slug']],
                    [
                        'category_id' => $catMap[$item['category']]->id,
                        'brand_id' => $brandMap[$item['brand']]->id,
                        'name' => $item['name'],
                        'sku' => $item['sku'],
                        'barcode' => $barcode,
                        'product_type' => 'single',
                        'short_description' => $item['short_description'],
                        'description' => $item['description'],
                        'specifications' => $item['specifications'],
                        'price' => $item['price'],
                        'sale_price' => $item['sale_price'],
                        'cost_price' => $item['cost_price'],
                        'status' => 'active',
                        'is_featured' => $item['is_featured'],
                        'is_trending' => $item['is_trending'],
                        'rating_avg' => 4.7,
                        'reviews_count' => 18,
                        'sales_count' => 32,
                    ]
                );

                $defaultGalleryByCategory = [
                    'smartphones' => [
                        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=800&q=80',
                    ],
                    'laptops-computers' => [
                        'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=800&q=80',
                    ],
                    'audio-headphones' => [
                        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80',
                    ],
                    'smartwatches-wearables' => [
                        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
                    ],
                    'home-kitchen' => [
                        'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80',
                    ],
                    'gaming-accessories' => [
                        'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80',
                    ],
                    'fashion-apparel' => [
                        'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
                    ],
                    'footwear-sneakers' => [
                        'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
                        'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=800&q=80',
                    ],
                ];

                $gallery = $item['gallery'] ?? $defaultGalleryByCategory[$item['category']] ?? [];
                $videoUrl = $item['video_url'] ?? ($item['is_featured'] ? 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' : null);
                $this->syncSeedMedia($product, $item['image'], $gallery, $videoUrl);

                $inventory = Inventory::query()->updateOrCreate(
                    ['product_id' => $product->id, 'product_variant_id' => null],
                    ['quantity' => $item['stock'], 'low_stock_threshold' => 5]
                );

                if ($inventory->wasRecentlyCreated && $item['stock'] > 0) {
                    StockMovement::query()->create([
                        'inventory_id' => $inventory->id,
                        'type' => 'initial',
                        'quantity_delta' => $item['stock'],
                        'quantity_after' => $item['stock'],
                        'unit_cost' => $item['cost_price'],
                        'total_cost' => round($item['stock'] * $item['cost_price'], 2),
                        'reason' => 'Initial seeded stock',
                    ]);
                }
            }

            // 4. 20 Real Variant Products
            $variantProducts = [
                [
                    'category' => 'smartphones',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy A55 5G',
                    'slug' => 'samsung-galaxy-a55-5g',
                    'sku' => 'SAM-A55-BASE',
                    'short_description' => '6.6" Super AMOLED 120Hz display, Exynos 1480, 50MP OIS camera.',
                    'description' => 'Metal frame with Gorilla Glass Victus+, 5000mAh battery, and IP67 water resistance.',
                    'specifications' => ['Display' => '6.6" Super AMOLED 120Hz', 'Battery' => '5000mAh', 'Rating' => 'IP67'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'SAM-A55-8-BLK-128', 'name' => '8GB · Black · 128GB', 'attributes' => ['RAM' => '8GB', 'Color' => 'Black', 'Storage' => '128GB'], 'price' => 45990, 'sale_price' => 42490, 'cost_price' => 35500, 'stock' => 20],
                        ['sku' => 'SAM-A55-8-NVY-128', 'name' => '8GB · Navy · 128GB', 'attributes' => ['RAM' => '8GB', 'Color' => 'Navy', 'Storage' => '128GB'], 'price' => 45990, 'sale_price' => 42490, 'cost_price' => 35500, 'stock' => 14],
                        ['sku' => 'SAM-A55-12-BLU-256', 'name' => '12GB · Blue · 256GB', 'attributes' => ['RAM' => '12GB', 'Color' => 'Blue', 'Storage' => '256GB'], 'price' => 51990, 'sale_price' => 48490, 'cost_price' => 40200, 'stock' => 12],
                        ['sku' => 'SAM-A55-12-SLV-256', 'name' => '12GB · Silver · 256GB', 'attributes' => ['RAM' => '12GB', 'Color' => 'Silver', 'Storage' => '256GB'], 'price' => 51990, 'sale_price' => 48490, 'cost_price' => 40200, 'stock' => 0],
                    ],
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy S24 Ultra',
                    'slug' => 'samsung-galaxy-s24-ultra',
                    'sku' => 'SAM-S24U-BASE',
                    'short_description' => 'Titanium frame, 200MP Quad Telephoto camera, Snapdragon 8 Gen 3, S Pen.',
                    'description' => 'Galaxy AI flagship with 6.8" QHD+ Dynamic AMOLED 2X anti-reflective display.',
                    'specifications' => ['Processor' => 'Snapdragon 8 Gen 3', 'Camera' => '200MP', 'S Pen' => 'Built-in'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'SAM-S24U-12-GRY-256', 'name' => '12GB · Grey · 256GB', 'attributes' => ['RAM' => '12GB', 'Color' => 'Grey', 'Storage' => '256GB'], 'price' => 145000, 'sale_price' => 138500, 'cost_price' => 118000, 'stock' => 10],
                        ['sku' => 'SAM-S24U-12-BLK-512', 'name' => '12GB · Black · 512GB', 'attributes' => ['RAM' => '12GB', 'Color' => 'Black', 'Storage' => '512GB'], 'price' => 162000, 'sale_price' => 154900, 'cost_price' => 132000, 'stock' => 7],
                        ['sku' => 'SAM-S24U-16-GLD-1TB', 'name' => '16GB · Gold · 1TB', 'attributes' => ['RAM' => '16GB', 'Color' => 'Gold', 'Storage' => '1TB'], 'price' => 185000, 'sale_price' => 176000, 'cost_price' => 151000, 'stock' => 4, 'is_preorder' => true, 'preorder_limit' => 15],
                    ],
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'apple',
                    'name' => 'Apple iPhone 15 Pro Max',
                    'slug' => 'apple-iphone-15-pro-max',
                    'sku' => 'APL-15PM-BASE',
                    'short_description' => 'Aerospace-grade titanium, A17 Pro chip, and 5x Optical Telephoto camera.',
                    'description' => '6.7" Super Retina XDR ProMotion display with USB-C 10Gbps and Action Button.',
                    'specifications' => ['Chip' => 'A17 Pro', 'Display' => '6.7" 120Hz OLED', 'Port' => 'USB-C'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'APL-15PM-256-SLV', 'name' => 'Silver · 256GB', 'attributes' => ['Color' => 'Silver', 'Storage' => '256GB'], 'price' => 165000, 'sale_price' => 158000, 'cost_price' => 139000, 'stock' => 12],
                        ['sku' => 'APL-15PM-512-BLU', 'name' => 'Blue · 512GB', 'attributes' => ['Color' => 'Blue', 'Storage' => '512GB'], 'price' => 189000, 'sale_price' => 181000, 'cost_price' => 159000, 'stock' => 6],
                    ],
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'apple',
                    'name' => 'Apple iPhone 15',
                    'slug' => 'apple-iphone-15',
                    'sku' => 'APL-IP15-BASE',
                    'short_description' => 'Dynamic Island, 48MP Main camera, A16 Bionic, and USB-C.',
                    'description' => 'Color-infused back glass with Ceramic Shield front and all-day battery life.',
                    'specifications' => ['Chip' => 'A16 Bionic', 'Display' => '6.1" Super Retina XDR', 'Camera' => '48MP'],
                    'is_featured' => true,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'APL-IP15-128-PNK', 'name' => 'Pink · 128GB', 'attributes' => ['Color' => 'Pink', 'Storage' => '128GB'], 'price' => 109000, 'sale_price' => 103500, 'cost_price' => 89000, 'stock' => 14],
                        ['sku' => 'APL-IP15-256-BLK', 'name' => 'Black · 256GB', 'attributes' => ['Color' => 'Black', 'Storage' => '256GB'], 'price' => 122000, 'sale_price' => 116000, 'cost_price' => 99500, 'stock' => 11],
                    ],
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'xiaomi',
                    'name' => 'Xiaomi 14 Ultra Leica Edition',
                    'slug' => 'xiaomi-14-ultra-leica',
                    'sku' => 'XIA-14U-BASE',
                    'short_description' => 'Leica Summilux quad 50MP camera, Snapdragon 8 Gen 3, 90W HyperCharge.',
                    'description' => '1-inch main sensor with variable aperture and 120Hz LTPO AMOLED curved display.',
                    'specifications' => ['Camera' => 'Leica Quad 50MP', 'Chip' => 'Snapdragon 8 Gen 3', 'Charging' => '90W Wired'],
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'XIA-14U-512-BLK', 'name' => 'Black · 512GB', 'attributes' => ['Color' => 'Black', 'Storage' => '512GB'], 'price' => 118000, 'sale_price' => 112000, 'cost_price' => 94000, 'stock' => 8],
                        ['sku' => 'XIA-14U-512-WHT', 'name' => 'White · 512GB', 'attributes' => ['Color' => 'White', 'Storage' => '512GB'], 'price' => 118000, 'sale_price' => 112000, 'cost_price' => 94000, 'stock' => 6],
                    ],
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'xiaomi',
                    'name' => 'Xiaomi Redmi Note 13 Pro+ 5G',
                    'slug' => 'xiaomi-redmi-note-13-pro-plus',
                    'sku' => 'XIA-RN13PP-BASE',
                    'short_description' => '200MP OIS camera, 120W HyperCharge, curved 1.5K AMOLED, IP68.',
                    'description' => 'MediaTek Dimensity 7200-Ultra with 19-minute 0-100% fast charging.',
                    'specifications' => ['Camera' => '200MP OIS', 'Charging' => '120W', 'Protection' => 'IP68'],
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'XIA-RN13PP-256-BLK', 'name' => 'Black · 256GB', 'attributes' => ['Color' => 'Black', 'Storage' => '256GB'], 'price' => 42990, 'sale_price' => 39490, 'cost_price' => 32500, 'stock' => 24],
                        ['sku' => 'XIA-RN13PP-512-WHT', 'name' => 'White · 512GB', 'attributes' => ['Color' => 'White', 'Storage' => '512GB'], 'price' => 47990, 'sale_price' => 44490, 'cost_price' => 36500, 'stock' => 16],
                    ],
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'apple',
                    'name' => 'Apple MacBook Air 13" M3',
                    'slug' => 'apple-macbook-air-13-m3',
                    'sku' => 'APL-MBA13M3-BASE',
                    'short_description' => 'Apple M3 8-core CPU, 18-hour battery, Liquid Retina display, fanless design.',
                    'description' => 'Thin, light, and silent powerhouse with MagSafe 3 and dual external display support.',
                    'specifications' => ['Chip' => 'Apple M3', 'Display' => '13.6" Liquid Retina', 'Battery' => '18 Hours'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'APL-MBAM3-8-GRY-256', 'name' => '8GB · Grey · 256GB', 'attributes' => ['RAM' => '8GB', 'Color' => 'Grey', 'Storage' => '256GB'], 'price' => 139000, 'sale_price' => 132000, 'cost_price' => 114000, 'stock' => 11],
                        ['sku' => 'APL-MBAM3-8-SLV-256', 'name' => '8GB · Silver · 256GB', 'attributes' => ['RAM' => '8GB', 'Color' => 'Silver', 'Storage' => '256GB'], 'price' => 139000, 'sale_price' => 132000, 'cost_price' => 114000, 'stock' => 8],
                        ['sku' => 'APL-MBAM3-16-BLK-512', 'name' => '16GB · Black · 512GB', 'attributes' => ['RAM' => '16GB', 'Color' => 'Black', 'Storage' => '512GB'], 'price' => 169000, 'sale_price' => 161500, 'cost_price' => 139000, 'stock' => 7],
                        ['sku' => 'APL-MBAM3-16-GLD-512', 'name' => '16GB · Gold · 512GB', 'attributes' => ['RAM' => '16GB', 'Color' => 'Gold', 'Storage' => '512GB'], 'price' => 172000, 'sale_price' => 164000, 'cost_price' => 141000, 'stock' => 5],
                    ],
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'asus',
                    'name' => 'ASUS ROG Zephyrus G14 OLED',
                    'slug' => 'asus-rog-zephyrus-g14-oled',
                    'sku' => 'ASU-G14-BASE',
                    'short_description' => '14" 3K 120Hz Nebula OLED, Ryzen 9 8945HS, GeForce RTX 4060/4070.',
                    'description' => 'CNC-milled aluminum chassis with Slash Lighting and Pantone-validated OLED.',
                    'specifications' => ['Display' => '14" 3K 120Hz OLED', 'CPU' => 'Ryzen 9 8945HS', 'Weight' => '1.5kg'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'ASU-G14-16-GRY-1TB', 'name' => '16GB · Grey · 1TB', 'attributes' => ['RAM' => '16GB', 'Color' => 'Grey', 'Storage' => '1TB'], 'price' => 215000, 'sale_price' => 204000, 'cost_price' => 176000, 'stock' => 6],
                        ['sku' => 'ASU-G14-16-SLV-512', 'name' => '16GB · Silver · 512GB', 'attributes' => ['RAM' => '16GB', 'Color' => 'Silver', 'Storage' => '512GB'], 'price' => 198000, 'sale_price' => 189000, 'cost_price' => 162000, 'stock' => 8],
                        ['sku' => 'ASU-G14-32-WHT-1TB', 'name' => '32GB · White · 1TB', 'attributes' => ['RAM' => '32GB', 'Color' => 'White', 'Storage' => '1TB'], 'price' => 248000, 'sale_price' => 235000, 'cost_price' => 202000, 'stock' => 4],
                        ['sku' => 'ASU-G14-32-BLK-1TB', 'name' => '32GB · Black · 1TB', 'attributes' => ['RAM' => '32GB', 'Color' => 'Black', 'Storage' => '1TB'], 'price' => 252000, 'sale_price' => 239000, 'cost_price' => 205000, 'stock' => 3],
                    ],
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'asus',
                    'name' => 'ASUS VivoBook 15 OLED',
                    'slug' => 'asus-vivobook-15-oled',
                    'sku' => 'ASU-VB15-BASE',
                    'short_description' => '15.6" FHD OLED 600-nit display, Intel Core i5 13th Gen, 180° hinge.',
                    'description' => 'Everyday creator laptop with ASUS Antimicrobial Guard and rapid charging.',
                    'specifications' => ['Display' => '15.6" FHD OLED', 'CPU' => 'Intel Core i5-13500H', 'OS' => 'Windows 11'],
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'ASU-VB15-8-512-SLV', 'name' => 'Silver · 8GB · 512GB', 'attributes' => ['Color' => 'Silver', 'RAM' => '8GB', 'Storage' => '512GB'], 'price' => 78000, 'sale_price' => 73500, 'cost_price' => 61000, 'stock' => 15],
                        ['sku' => 'ASU-VB15-16-512-BLK', 'name' => 'Black · 16GB · 512GB', 'attributes' => ['Color' => 'Black', 'RAM' => '16GB', 'Storage' => '512GB'], 'price' => 86000, 'sale_price' => 81000, 'cost_price' => 67500, 'stock' => 12],
                    ],
                ],
                [
                    'category' => 'laptops-computers',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy Tab S9 FE (Wi-Fi)',
                    'slug' => 'samsung-galaxy-tab-s9-fe',
                    'sku' => 'SAM-TS9FE-BASE',
                    'short_description' => '10.9" 90Hz display, S Pen included, IP68 water & dust resistance.',
                    'description' => 'Exynos 1380 tablet built for note-taking, sketching, and streaming.',
                    'specifications' => ['Display' => '10.9" 90Hz', 'S Pen' => 'Included', 'Rating' => 'IP68'],
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'SAM-TS9FE-128-GRY', 'name' => 'Grey · 128GB', 'attributes' => ['Color' => 'Grey', 'Storage' => '128GB'], 'price' => 54000, 'sale_price' => 49900, 'cost_price' => 41000, 'stock' => 13],
                        ['sku' => 'SAM-TS9FE-256-SLV', 'name' => 'Silver · 256GB', 'attributes' => ['Color' => 'Silver', 'Storage' => '256GB'], 'price' => 62000, 'sale_price' => 57900, 'cost_price' => 47500, 'stock' => 9],
                    ],
                ],
                [
                    'category' => 'smartwatches-wearables',
                    'brand' => 'apple',
                    'name' => 'Apple Watch Series 9 GPS',
                    'slug' => 'apple-watch-series-9-gps',
                    'sku' => 'APL-AWS9-BASE',
                    'short_description' => 'S9 SiP, Double Tap gesture, 2000-nit Always-On Retina display.',
                    'description' => 'Advanced health sensors with ECG, blood oxygen, and crash detection.',
                    'specifications' => ['Chip' => 'S9 SiP', 'Brightness' => '2000 nits', 'Waterproof' => '50m'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'APL-AWS9-41-BLK', 'name' => 'Black · 41mm', 'attributes' => ['Color' => 'Black', 'Edition' => 'Standard'], 'price' => 52000, 'sale_price' => 48500, 'cost_price' => 40500, 'stock' => 14],
                        ['sku' => 'APL-AWS9-45-SLV', 'name' => 'Silver · 45mm', 'attributes' => ['Color' => 'Silver', 'Edition' => 'Pro'], 'price' => 56500, 'sale_price' => 52900, 'cost_price' => 44000, 'stock' => 12],
                    ],
                ],
                [
                    'category' => 'smartwatches-wearables',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy Watch 6 Classic',
                    'slug' => 'samsung-galaxy-watch-6-classic',
                    'sku' => 'SAM-GW6C-BASE',
                    'short_description' => 'Rotating stainless steel bezel, Sapphire Crystal glass, Wear OS.',
                    'description' => 'BioActive sensor for body composition, sleep coaching, and heart rate zones.',
                    'specifications' => ['Bezel' => 'Rotating Stainless Steel', 'Glass' => 'Sapphire Crystal', 'OS' => 'Wear OS'],
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'SAM-GW6C-43-BLK', 'name' => 'Black · Standard', 'attributes' => ['Color' => 'Black', 'Edition' => 'Standard'], 'price' => 36500, 'sale_price' => 33500, 'cost_price' => 27000, 'stock' => 16],
                        ['sku' => 'SAM-GW6C-47-SLV', 'name' => 'Silver · Official', 'attributes' => ['Color' => 'Silver', 'Edition' => 'Official'], 'price' => 39500, 'sale_price' => 36500, 'cost_price' => 29500, 'stock' => 11],
                    ],
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'sony',
                    'name' => 'Sony WF-1000XM5 Noise Cancelling Earbuds',
                    'slug' => 'sony-wf-1000xm5-earbuds',
                    'sku' => 'SNY-WFXM5-BASE',
                    'short_description' => 'Dynamic Driver X, LDAC Hi-Res audio, bone conduction call sensors.',
                    'description' => 'Compact ergonomic buds with 24 hours total battery life and wireless Qi charging.',
                    'specifications' => ['ANC' => 'Multi-Noise Sensor', 'Codec' => 'LDAC / AAC / SBC', 'Rating' => 'IPX4'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'SNY-WFXM5-BLK', 'name' => 'Black · Global', 'attributes' => ['Color' => 'Black', 'Edition' => 'Global'], 'price' => 31500, 'sale_price' => 28900, 'cost_price' => 23500, 'stock' => 19],
                        ['sku' => 'SNY-WFXM5-SLV', 'name' => 'Silver · Global', 'attributes' => ['Color' => 'Silver', 'Edition' => 'Global'], 'price' => 31500, 'sale_price' => 28900, 'cost_price' => 23500, 'stock' => 14],
                    ],
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'apple',
                    'name' => 'Apple AirPods Pro (2nd Generation, USB-C)',
                    'slug' => 'apple-airpods-pro-2-usbc',
                    'sku' => 'APL-APP2-BASE',
                    'short_description' => 'H2 chip, Adaptive Audio, 2x Active Noise Cancellation, MagSafe USB-C case.',
                    'description' => 'IP54 dust, sweat, and water resistance with Precision Finding speaker on case.',
                    'specifications' => ['Chip' => 'Apple H2', 'Charging' => 'USB-C / MagSafe', 'Rating' => 'IP54'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'APL-APP2-WHT-STD', 'name' => 'White · Standard', 'attributes' => ['Color' => 'White', 'Edition' => 'Standard'], 'price' => 29500, 'sale_price' => 27490, 'cost_price' => 22800, 'stock' => 25],
                        ['sku' => 'APL-APP2-WHT-OFF', 'name' => 'White · Official', 'attributes' => ['Color' => 'White', 'Edition' => 'Official'], 'price' => 32900, 'sale_price' => 30900, 'cost_price' => 25500, 'stock' => 12],
                    ],
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'anker',
                    'name' => 'Anker Soundcore Space Q45 ANC Headphones',
                    'slug' => 'anker-soundcore-space-q45',
                    'sku' => 'ANK-SQ45-BASE',
                    'short_description' => 'Up to 98% noise reduction, 50-hour ANC playtime, LDAC Hi-Res sound.',
                    'description' => 'Dual-layer silk and ceramic drivers with adaptive ANC for travel and office.',
                    'specifications' => ['Battery' => '50 Hours (ANC On)', 'Codec' => 'LDAC', 'Bluetooth' => '5.3'],
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'ANK-SQ45-BLK', 'name' => 'Black', 'attributes' => ['Color' => 'Black'], 'price' => 14500, 'sale_price' => 12900, 'cost_price' => 9800, 'stock' => 22],
                        ['sku' => 'ANK-SQ45-BLU', 'name' => 'Blue', 'attributes' => ['Color' => 'Blue'], 'price' => 14500, 'sale_price' => 12900, 'cost_price' => 9800, 'stock' => 17],
                        ['sku' => 'ANK-SQ45-WHT', 'name' => 'White', 'attributes' => ['Color' => 'White'], 'price' => 14500, 'sale_price' => 12900, 'cost_price' => 9800, 'stock' => 13],
                    ],
                ],
                [
                    'category' => 'gaming-accessories',
                    'brand' => 'logitech',
                    'name' => 'Logitech G733 Lightspeed Wireless RGB Headset',
                    'slug' => 'logitech-g733-lightspeed-headset',
                    'sku' => 'LOG-G733-BASE',
                    'short_description' => '278g ultra-light gaming headset with Blue VO!CE mic and LIGHTSYNC RGB.',
                    'description' => 'PRO-G 40mm drivers, DTS Headphone:X 2.0 surround, and 29-hour wireless battery.',
                    'specifications' => ['Weight' => '278g', 'Wireless' => '20m Lightspeed', 'Battery' => '29 Hours'],
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'LOG-G733-BLK', 'name' => 'Black', 'attributes' => ['Color' => 'Black'], 'price' => 16900, 'sale_price' => 15200, 'cost_price' => 12000, 'stock' => 15],
                        ['sku' => 'LOG-G733-WHT', 'name' => 'White', 'attributes' => ['Color' => 'White'], 'price' => 16900, 'sale_price' => 15200, 'cost_price' => 12000, 'stock' => 10],
                    ],
                ],
                [
                    'category' => 'footwear-sneakers',
                    'brand' => 'nike',
                    'name' => 'Nike Air Force 1 \'07 Classic Sneakers',
                    'slug' => 'nike-air-force-1-07',
                    'sku' => 'NIK-AF1-BASE',
                    'short_description' => 'Crisp stitched leather overlays, Nike Air cushioning, low-cut silhouette.',
                    'description' => 'The iconic basketball original updated with durable rubber pivot-circle outsole.',
                    'specifications' => ['Upper' => 'Full-Grain Leather', 'Cushioning' => 'Nike Air', 'Style' => 'Low-Top'],
                    'is_featured' => true,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'NIK-AF1-WHT-M', 'name' => 'White · M', 'attributes' => ['Color' => 'White', 'Size' => 'M'], 'price' => 14500, 'sale_price' => 13200, 'cost_price' => 9800, 'stock' => 18],
                        ['sku' => 'NIK-AF1-WHT-L', 'name' => 'White · L', 'attributes' => ['Color' => 'White', 'Size' => 'L'], 'price' => 14500, 'sale_price' => 13200, 'cost_price' => 9800, 'stock' => 22],
                        ['sku' => 'NIK-AF1-BLK-XL', 'name' => 'Black · XL', 'attributes' => ['Color' => 'Black', 'Size' => 'XL'], 'price' => 14900, 'sale_price' => 13600, 'cost_price' => 10100, 'stock' => 14],
                    ],
                ],
                [
                    'category' => 'footwear-sneakers',
                    'brand' => 'adidas',
                    'name' => 'Adidas Ultraboost Light Running Shoes',
                    'slug' => 'adidas-ultraboost-light',
                    'sku' => 'ADI-UBL-BASE',
                    'short_description' => '30% lighter BOOST midsole, PRIMEKNIT+ forged upper, Continental rubber grip.',
                    'description' => 'High-energy return running shoe engineered for daily road miles and comfort.',
                    'specifications' => ['Midsole' => 'Light BOOST', 'Outsole' => 'Continental Rubber', 'Fit' => 'Regular'],
                    'is_featured' => true,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'ADI-UBL-BLK-M', 'name' => 'Black · M', 'attributes' => ['Color' => 'Black', 'Size' => 'M'], 'price' => 18500, 'sale_price' => 16500, 'cost_price' => 12600, 'stock' => 15],
                        ['sku' => 'ADI-UBL-WHT-L', 'name' => 'White · L', 'attributes' => ['Color' => 'White', 'Size' => 'L'], 'price' => 18500, 'sale_price' => 16500, 'cost_price' => 12600, 'stock' => 19],
                    ],
                ],
                [
                    'category' => 'fashion-apparel',
                    'brand' => 'nike',
                    'name' => 'Nike Dri-FIT Training T-Shirt',
                    'slug' => 'nike-dri-fit-training-tshirt',
                    'sku' => 'NIK-DFIT-BASE',
                    'short_description' => 'Sweat-wicking breathable jersey fabric for gym and everyday wear.',
                    'description' => 'Soft cotton-poly blend with Nike Dri-FIT moisture-wicking technology.',
                    'specifications' => ['Fabric' => 'Cotton / Polyester', 'Fit' => 'Standard', 'Tech' => 'Dri-FIT'],
                    'is_featured' => false,
                    'is_trending' => false,
                    'image' => 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'NIK-DFIT-BLK-M', 'name' => 'Black · M', 'attributes' => ['Color' => 'Black', 'Size' => 'M'], 'price' => 3200, 'sale_price' => 2790, 'cost_price' => 1850, 'stock' => 30],
                        ['sku' => 'NIK-DFIT-NVY-L', 'name' => 'Navy · L', 'attributes' => ['Color' => 'Navy', 'Size' => 'L'], 'price' => 3200, 'sale_price' => 2790, 'cost_price' => 1850, 'stock' => 35],
                        ['sku' => 'NIK-DFIT-GRY-XL', 'name' => 'Grey · XL', 'attributes' => ['Color' => 'Grey', 'Size' => 'XL'], 'price' => 3200, 'sale_price' => 2790, 'cost_price' => 1850, 'stock' => 25],
                    ],
                ],
                [
                    'category' => 'home-kitchen',
                    'brand' => 'philips',
                    'name' => 'Philips Hue White & Color Smart Bulb Kit',
                    'slug' => 'philips-hue-smart-bulb-kit',
                    'sku' => 'PHL-HUE-BASE',
                    'short_description' => '16 million colors, 1100 lumens, Matter & Alexa/Google Home compatible.',
                    'description' => 'Create instant ambiance in any room with voice control and Hue Bridge automation.',
                    'specifications' => ['Brightness' => '1100 lm (75W Eq)', 'Socket' => 'E27', 'Colors' => '16 Million'],
                    'is_featured' => false,
                    'is_trending' => true,
                    'image' => 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=800&q=80',
                    'variants' => [
                        ['sku' => 'PHL-HUE-2PK', 'name' => 'White · 2 Pack', 'attributes' => ['Color' => 'White', 'Pack' => '2 Pack'], 'price' => 9800, 'sale_price' => 8900, 'cost_price' => 6400, 'stock' => 20],
                        ['sku' => 'PHL-HUE-3PK', 'name' => 'White · 3 Pack', 'attributes' => ['Color' => 'White', 'Pack' => '3 Pack'], 'price' => 13900, 'sale_price' => 12600, 'cost_price' => 9200, 'stock' => 14],
                    ],
                ],
            ];

            foreach ($variantProducts as $item) {
                $firstVariant = $item['variants'][0];
                $productBarcode = (string) (++$barcodeSeq);

                $product = Product::query()->updateOrCreate(
                    ['slug' => $item['slug']],
                    [
                        'category_id' => $catMap[$item['category']]->id,
                        'brand_id' => $brandMap[$item['brand']]->id,
                        'name' => $item['name'],
                        'sku' => $item['sku'],
                        'barcode' => $productBarcode,
                        'product_type' => 'variable',
                        'short_description' => $item['short_description'],
                        'description' => $item['description'],
                        'specifications' => $item['specifications'],
                        'price' => $firstVariant['price'],
                        'sale_price' => $firstVariant['sale_price'],
                        'cost_price' => $firstVariant['cost_price'],
                        'status' => 'active',
                        'is_featured' => $item['is_featured'],
                        'is_trending' => $item['is_trending'],
                        'rating_avg' => 4.8,
                        'reviews_count' => 26,
                        'sales_count' => 48,
                    ]
                );

                $gallery = $item['gallery'] ?? $defaultGalleryByCategory[$item['category']] ?? [];
                $videoUrl = $item['video_url'] ?? 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
                $this->syncSeedMedia($product, $item['image'], $gallery, $videoUrl);

                foreach ($item['variants'] as $v) {
                    $variantBarcode = (string) (++$barcodeSeq);

                    $variant = ProductVariant::query()->updateOrCreate(
                        ['sku' => $v['sku']],
                        [
                            'product_id' => $product->id,
                            'barcode' => $variantBarcode,
                            'name' => $v['name'],
                            'price' => $v['price'],
                            'sale_price' => $v['sale_price'],
                            'cost_price' => $v['cost_price'],
                            'attributes' => $v['attributes'],
                            'is_active' => true,
                            'is_preorder' => (bool) ($v['is_preorder'] ?? false),
                            'preorder_limit' => $v['preorder_limit'] ?? null,
                        ]
                    );

                    $inventory = Inventory::query()->updateOrCreate(
                        ['product_id' => $product->id, 'product_variant_id' => $variant->id],
                        ['quantity' => $v['stock'], 'low_stock_threshold' => 4]
                    );

                    if ($inventory->wasRecentlyCreated && $v['stock'] > 0) {
                        StockMovement::query()->create([
                            'inventory_id' => $inventory->id,
                            'type' => 'initial',
                            'quantity_delta' => $v['stock'],
                            'quantity_after' => $v['stock'],
                            'unit_cost' => $v['cost_price'],
                            'total_cost' => round($v['stock'] * $v['cost_price'], 2),
                            'reason' => "Initial seeded stock for {$v['name']}",
                        ]);
                    }
                }
            }
        });

        Cache::forget('admin.products.global_summary');
    }

    /**
     * @param  array<int, string>  $galleryImages
     */
    private function syncSeedMedia(Product $product, string $primaryImage, array $galleryImages = [], ?string $videoUrl = null): void
    {
        ProductImage::query()->where('product_id', $product->id)->delete();

        ProductImage::query()->create([
            'product_id' => $product->id,
            'url' => $primaryImage,
            'media_type' => 'image',
            'alt_text' => $product->name,
            'is_primary' => true,
            'sort_order' => 0,
        ]);

        $sortOrder = 1;
        foreach ($galleryImages as $url) {
            if ($url === '' || $url === $primaryImage) {
                continue;
            }
            ProductImage::query()->create([
                'product_id' => $product->id,
                'url' => $url,
                'media_type' => 'image',
                'alt_text' => $product->name,
                'is_primary' => false,
                'sort_order' => $sortOrder++,
            ]);
        }

        if ($videoUrl !== null && $videoUrl !== '') {
            ProductImage::query()->create([
                'product_id' => $product->id,
                'url' => $videoUrl,
                'media_type' => 'video',
                'alt_text' => "{$product->name} video",
                'is_primary' => false,
                'sort_order' => 99,
            ]);
        }
    }
}
