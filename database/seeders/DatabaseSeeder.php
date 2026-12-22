<?php

namespace Database\Seeders;

use App\Models\Coupon;
use App\Models\ShippingMethod;
use App\Models\ShippingZone;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            ProductAttributeSeeder::class,
            CatalogSeeder::class,
            BlogPostSeeder::class,
            LandingPageSeeder::class,
        ]);

        $zone = ShippingZone::query()->firstOrCreate(
            ['name' => 'Bangladesh Nationwide'],
            ['cities' => ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna'], 'is_active' => true]
        );

        ShippingMethod::query()->firstOrCreate(
            ['code' => 'inside_dhaka'],
            [
                'shipping_zone_id' => $zone->id,
                'name' => 'Inside Dhaka Express',
                'charge' => 60.00,
                'estimated_days' => '1-2 business days',
                'is_active' => true,
            ]
        );

        ShippingMethod::query()->firstOrCreate(
            ['code' => 'outside_dhaka'],
            [
                'shipping_zone_id' => $zone->id,
                'name' => 'Outside Dhaka Standard',
                'charge' => 120.00,
                'estimated_days' => '2-4 business days',
                'is_active' => true,
            ]
        );

        Coupon::query()->firstOrCreate(
            ['code' => 'VOX10'],
            [
                'name' => 'Welcome 10% Off',
                'type' => 'percentage',
                'value' => 10.00,
                'min_order_amount' => 1000.00,
                'max_discount_amount' => 2000.00,
                'per_user_limit' => 3,
                'is_active' => true,
            ]
        );
    }
}
