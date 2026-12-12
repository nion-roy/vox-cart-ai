<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartAndCheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_cart_add_coupon_and_idempotent_checkout_deduct_inventory(): void
    {
        $this->seed(DatabaseSeeder::class);
        $user = User::factory()->create();
        $product = Product::query()->where('slug', 'samsung-galaxy-a55-5g')->firstOrFail();
        $initialStock = $product->inventory->quantity;

        $this->actingAs($user)
            ->postJson('/api/v1/cart/items', [
                'product_id' => $product->id,
                'quantity' => 2,
            ])
            ->assertOk()
            ->assertJsonPath('data.items_count', 2);

        $this->actingAs($user)
            ->postJson('/api/v1/cart/coupon', ['coupon_code' => 'VOX10'])
            ->assertOk();

        $checkoutPayload = [
            'idempotency_key' => 'test-idem-001',
            'customer_name' => 'Nion Roy',
            'customer_email' => $user->email,
            'customer_phone' => '+8801711111111',
            'payment_method' => 'cod',
            'shipping_address' => [
                'address_line_1' => 'House 12, Road 4, Banani',
                'city' => 'Dhaka',
            ],
        ];

        $firstOrder = $this->actingAs($user)
            ->postJson('/api/v1/checkout', $checkoutPayload)
            ->assertCreated()
            ->json('data');

        // Idempotent retry returns the same order without double-deducting stock
        $secondOrder = $this->actingAs($user)
            ->postJson('/api/v1/checkout', $checkoutPayload)
            ->assertCreated()
            ->json('data');

        $this->assertSame($firstOrder['id'], $secondOrder['id']);
        $this->assertSame($initialStock - 2, $product->inventory->fresh()->quantity);

        $this->actingAs($user)
            ->get("/checkout/success/{$firstOrder['order_number']}")
            ->assertOk();

        $otherUser = User::factory()->create();
        $this->actingAs($otherUser)
            ->get("/checkout/success/{$firstOrder['order_number']}")
            ->assertForbidden();
    }
}
