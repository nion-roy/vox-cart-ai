<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $categories = [
                ['name' => 'Smartphones', 'slug' => 'smartphones', 'sort_order' => 1, 'is_featured' => true],
                ['name' => 'Laptops', 'slug' => 'laptops', 'sort_order' => 2, 'is_featured' => true],
                ['name' => 'Audio & Headphones', 'slug' => 'audio-headphones', 'sort_order' => 3, 'is_featured' => true],
                ['name' => 'Smartwatches', 'slug' => 'smartwatches', 'sort_order' => 4, 'is_featured' => true],
                ['name' => 'Home & Kitchen', 'slug' => 'home-kitchen', 'sort_order' => 5, 'is_featured' => false],
            ];

            $catMap = [];
            foreach ($categories as $cat) {
                $catMap[$cat['slug']] = Category::query()->updateOrCreate(['slug' => $cat['slug']], $cat);
            }

            $brands = [
                ['name' => 'Samsung', 'slug' => 'samsung'],
                ['name' => 'Apple', 'slug' => 'apple'],
                ['name' => 'Sony', 'slug' => 'sony'],
                ['name' => 'Xiaomi', 'slug' => 'xiaomi'],
                ['name' => 'ASUS', 'slug' => 'asus'],
            ];

            $brandMap = [];
            foreach ($brands as $brand) {
                $brandMap[$brand['slug']] = Brand::query()->updateOrCreate(['slug' => $brand['slug']], $brand);
            }

            $products = [
                [
                    'category' => 'smartphones',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy A55 5G',
                    'slug' => 'samsung-galaxy-a55-5g',
                    'sku' => 'SAM-A55-128',
                    'short_description' => '6.6" Super AMOLED 120Hz display, Exynos 1480, 50MP OIS camera.',
                    'description' => 'Premium mid-range smartphone with Gorilla Glass Victus+, 5000mAh battery, and IP67 water resistance.',
                    'specifications' => ['Display' => '6.6" Super AMOLED 120Hz', 'RAM' => '8GB', 'Storage' => '128GB', 'Battery' => '5000mAh'],
                    'price' => 45990.00,
                    'sale_price' => 42490.00,
                    'is_featured' => true,
                    'is_trending' => true,
                    'rating_avg' => 4.7,
                    'reviews_count' => 42,
                    'sales_count' => 138,
                    'stock' => 25,
                    'image' => 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy S24 Ultra',
                    'slug' => 'samsung-galaxy-s24-ultra',
                    'sku' => 'SAM-S24U-256',
                    'short_description' => 'Titanium frame, Snapdragon 8 Gen 3, 200MP quad telephoto camera.',
                    'description' => 'Flagship Galaxy AI smartphone with built-in S Pen, 6.8" QHD+ Dynamic AMOLED 2X display, and 256GB storage.',
                    'specifications' => ['Display' => '6.8" QHD+ AMOLED', 'RAM' => '12GB', 'Storage' => '256GB', 'Chipset' => 'Snapdragon 8 Gen 3'],
                    'price' => 139990.00,
                    'sale_price' => 129990.00,
                    'is_featured' => true,
                    'is_trending' => true,
                    'rating_avg' => 4.9,
                    'reviews_count' => 64,
                    'sales_count' => 89,
                    'stock' => 12,
                    'image' => 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'xiaomi',
                    'name' => 'Xiaomi Redmi Note 13 Pro',
                    'slug' => 'xiaomi-redmi-note-13-pro',
                    'sku' => 'XIA-RN13P-256',
                    'short_description' => '200MP OIS camera, 67W turbo charging, 120Hz AMOLED.',
                    'description' => 'High-value everyday smartphone with 5100mAh battery and ultra-slim bezels.',
                    'specifications' => ['Display' => '6.67" AMOLED 120Hz', 'RAM' => '8GB', 'Storage' => '256GB', 'Charging' => '67W'],
                    'price' => 28990.00,
                    'sale_price' => 26490.00,
                    'is_featured' => true,
                    'is_trending' => false,
                    'rating_avg' => 4.5,
                    'reviews_count' => 51,
                    'sales_count' => 210,
                    'stock' => 40,
                    'image' => 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'sony',
                    'name' => 'Sony WH-1000XM5 Wireless ANC',
                    'slug' => 'sony-wh-1000xm5-wireless-anc',
                    'sku' => 'SON-XM5-BLK',
                    'short_description' => 'Industry-leading noise cancellation, 30-hour battery, multipoint.',
                    'description' => 'Flagship over-ear wireless headphones with 8 microphones, crystal-clear calls, and LDAC Hi-Res audio.',
                    'specifications' => ['Battery' => '30 Hours', 'ANC' => 'Dual Processor V1 + QN1', 'Bluetooth' => '5.2'],
                    'price' => 38500.00,
                    'sale_price' => 34900.00,
                    'is_featured' => true,
                    'is_trending' => true,
                    'rating_avg' => 4.8,
                    'reviews_count' => 39,
                    'sales_count' => 95,
                    'stock' => 18,
                    'image' => 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'laptops',
                    'brand' => 'asus',
                    'name' => 'ASUS Zenbook 14 OLED',
                    'slug' => 'asus-zenbook-14-oled',
                    'sku' => 'ASU-ZB14-U7',
                    'short_description' => 'Intel Core Ultra 7, 16GB LPDDR5X, 1TB SSD, 2.8K 120Hz OLED.',
                    'description' => 'Ultra-thin 1.2kg aluminum ultrabook built for creators and engineers.',
                    'specifications' => ['CPU' => 'Intel Core Ultra 7', 'RAM' => '16GB', 'SSD' => '1TB NVMe', 'Display' => '14" 2.8K OLED'],
                    'price' => 145000.00,
                    'sale_price' => null,
                    'is_featured' => true,
                    'is_trending' => false,
                    'rating_avg' => 4.8,
                    'reviews_count' => 19,
                    'sales_count' => 34,
                    'stock' => 9,
                    'image' => 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartwatches',
                    'brand' => 'apple',
                    'name' => 'Apple Watch Series 10 GPS',
                    'slug' => 'apple-watch-series-10-gps',
                    'sku' => 'APP-AW10-46',
                    'short_description' => 'Thinnest Apple Watch ever, wide-angle OLED, fast charging.',
                    'description' => 'Track workouts, heart rate, sleep apnea notifications, and calls seamlessly.',
                    'specifications' => ['Case' => '46mm Aluminum', 'Water Resistance' => '50m', 'Battery' => '18 Hours'],
                    'price' => 54900.00,
                    'sale_price' => 51900.00,
                    'is_featured' => false,
                    'is_trending' => true,
                    'rating_avg' => 4.9,
                    'reviews_count' => 27,
                    'sales_count' => 62,
                    'stock' => 14,
                    'image' => 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'smartphones',
                    'brand' => 'apple',
                    'name' => 'Apple iPhone 16 Pro 256GB',
                    'slug' => 'apple-iphone-16-pro-256gb',
                    'sku' => 'APP-IP16P-256',
                    'short_description' => 'Grade 5 titanium, A18 Pro chip, 4K 120fps Dolby Vision.',
                    'description' => 'Pro camera system with Camera Control and all-day battery life.',
                    'specifications' => ['Display' => '6.3" Super Retina XDR', 'Chip' => 'A18 Pro', 'Storage' => '256GB'],
                    'price' => 159900.00,
                    'sale_price' => 152900.00,
                    'is_featured' => true,
                    'is_trending' => true,
                    'rating_avg' => 4.9,
                    'reviews_count' => 31,
                    'sales_count' => 54,
                    'stock' => 10,
                    'image' => 'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'laptops',
                    'brand' => 'apple',
                    'name' => 'Apple MacBook Air 13" M3',
                    'slug' => 'apple-macbook-air-13-m3',
                    'sku' => 'APP-MBA-M3-16',
                    'short_description' => 'Apple M3 chip, 16GB Unified Memory, 512GB SSD, Liquid Retina.',
                    'description' => 'Silent fanless laptop with up to 18 hours of battery life.',
                    'specifications' => ['Chip' => 'Apple M3', 'RAM' => '16GB', 'SSD' => '512GB'],
                    'price' => 168000.00,
                    'sale_price' => 159500.00,
                    'is_featured' => true,
                    'is_trending' => false,
                    'rating_avg' => 4.9,
                    'reviews_count' => 22,
                    'sales_count' => 41,
                    'stock' => 8,
                    'image' => 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
                ],
                [
                    'category' => 'audio-headphones',
                    'brand' => 'samsung',
                    'name' => 'Samsung Galaxy Buds3 Pro',
                    'slug' => 'samsung-galaxy-buds3-pro',
                    'sku' => 'SAM-BUDS3P-SLV',
                    'short_description' => '24-bit Hi-Fi audio, Adaptive ANC, Blade Lights.',
                    'description' => 'Dual-amp earbuds with real-time Galaxy AI interpreter support.',
                    'specifications' => ['ANC' => 'Adaptive ANC', 'Water Resistance' => 'IP57', 'Battery' => '30h with case'],
                    'price' => 22900.00,
                    'sale_price' => 19900.00,
                    'is_featured' => false,
                    'is_trending' => true,
                    'rating_avg' => 4.6,
                    'reviews_count' => 18,
                    'sales_count' => 77,
                    'stock' => 30,
                    'image' => 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80',
                ],
            ];

            foreach ($products as $item) {
                $product = Product::query()->updateOrCreate(
                    ['slug' => $item['slug']],
                    [
                        'category_id' => $catMap[$item['category']]->id,
                        'brand_id' => $brandMap[$item['brand']]->id,
                        'name' => $item['name'],
                        'sku' => $item['sku'],
                        'short_description' => $item['short_description'],
                        'description' => $item['description'],
                        'specifications' => $item['specifications'],
                        'price' => $item['price'],
                        'sale_price' => $item['sale_price'],
                        'status' => 'active',
                        'is_featured' => $item['is_featured'],
                        'is_trending' => $item['is_trending'],
                        'rating_avg' => $item['rating_avg'],
                        'reviews_count' => $item['reviews_count'],
                        'sales_count' => $item['sales_count'],
                    ]
                );

                ProductImage::query()->updateOrCreate(
                    ['product_id' => $product->id, 'is_primary' => true],
                    ['url' => $item['image'], 'alt_text' => $item['name'], 'sort_order' => 0]
                );

                Inventory::query()->updateOrCreate(
                    ['product_id' => $product->id, 'product_variant_id' => null],
                    ['quantity' => $item['stock'], 'low_stock_threshold' => 5]
                );

                if ($item['slug'] === 'samsung-galaxy-a55-5g') {
                    $variant = ProductVariant::query()->updateOrCreate(
                        ['sku' => 'SAM-A55-256-NVY'],
                        [
                            'product_id' => $product->id,
                            'name' => 'Awesome Navy · 256GB',
                            'price' => 49990.00,
                            'sale_price' => 46990.00,
                            'attributes' => ['Color' => 'Awesome Navy', 'Storage' => '256GB'],
                            'is_active' => true,
                        ]
                    );

                    Inventory::query()->updateOrCreate(
                        ['product_id' => $product->id, 'product_variant_id' => $variant->id],
                        ['quantity' => 10, 'low_stock_threshold' => 3]
                    );
                }
            }
        });
    }
}
