<?php

namespace Database\Seeders;

use App\Models\ProductAttribute;
use App\Models\ProductAttributeValue;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ProductAttributeSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $attributes = [
                'Color' => ['Black', 'White', 'Blue', 'Red', 'Green', 'Silver', 'Gold', 'Grey', 'Pink', 'Navy'],
                'Size' => ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Free Size'],
                'Storage' => ['64GB', '128GB', '256GB', '512GB', '1TB'],
                'RAM' => ['4GB', '6GB', '8GB', '12GB', '16GB', '32GB'],
                'Weight' => ['100g', '250g', '500g', '1 KG', '2 KG', '5 KG', '10 KG', '20 KG', '40 KG'],
                'Material' => ['Cotton', 'Polyester', 'Leather', 'Metal', 'Plastic', 'Glass', 'Wood'],
                'Pack' => ['1 Pack', '2 Pack', '3 Pack', '5 Pack', '6 Pack', '12 Pack'],
                'Edition' => ['Standard', 'Pro', 'Global', 'Official', 'Limited'],
            ];

            foreach ($attributes as $name => $values) {
                $attribute = ProductAttribute::query()->updateOrCreate(
                    ['slug' => Str::slug($name)],
                    ['name' => $name, 'is_active' => true]
                );

                foreach ($values as $value) {
                    ProductAttributeValue::query()->firstOrCreate([
                        'product_attribute_id' => $attribute->id,
                        'value' => $value,
                    ]);
                }
            }
        });
    }
}
