<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Payment;
use App\Models\Product;
use App\Models\User;
use App\Services\CheckoutService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PaymentWebhookTest extends TestCase
{
    use RefreshDatabase;

    public function test_cod_payment_initiation_creates_payment_record(): void
    {
        $this->seed(DatabaseSeeder::class);
        $user = User::factory()->create();
        $product = Product::query()->firstOrFail();

        $this->actingAs($user)->postJson('/api/v1/cart/items', [
            'product_id' => $product->id,
            'quantity' => 1,
        ])->assertOk();

        $order = app(CheckoutService::class)->placeOrder($user, null, [
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'customer_phone' => '+8801700000001',
            'payment_method' => 'cod',
            'shipping_address' => [
                'address_line_1' => 'Dhanmondi 27',
                'city' => 'Dhaka',
            ],
        ]);

        $this->actingAs($user)
            ->postJson('/api/v1/payments/initiate', [
                'order_id' => $order->id,
                'gateway' => 'cod',
            ])
            ->assertOk()
            ->assertJsonPath('status', 'pending');

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'gateway' => 'cod',
        ]);
    }
}
