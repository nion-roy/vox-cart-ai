<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VoiceAssistantTest extends TestCase
{
    use RefreshDatabase;

    public function test_voice_assistant_searches_and_resolves_contextual_add_to_cart(): void
    {
        $this->seed(DatabaseSeeder::class);
        $user = User::factory()->create();

        $searchRes = $this->actingAs($user)
            ->postJson('/api/v1/voice/message', [
                'message' => 'Show me Samsung phones',
                'language' => 'en-US',
            ])
            ->assertOk()
            ->assertJsonPath('intent', 'search_products');

        $this->assertNotEmpty($searchRes->json('data.products'));

        $this->actingAs($user)
            ->postJson('/api/v1/voice/message', [
                'message' => 'Add the second one to my cart',
                'language' => 'en-US',
            ])
            ->assertOk()
            ->assertJsonPath('intent', 'add_to_cart')
            ->assertJsonPath('status', 'executed');

        $this->actingAs($user)
            ->getJson('/api/v1/cart')
            ->assertOk()
            ->assertJsonPath('data.items_count', 1);
    }

    public function test_voice_assistant_supports_bangla_input(): void
    {
        $this->seed(DatabaseSeeder::class);

        $response = $this->postJson('/api/v1/voice/message', [
            'message' => 'স্যামসাং ফোন দেখাও',
            'language' => 'bn-BD',
        ])
            ->assertOk()
            ->assertJsonPath('language', 'bn-BD');

        $this->assertNotEmpty($response->json('data.products'));
    }

    public function test_voice_assistant_answers_general_questions_in_bangla_and_english(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->postJson('/api/v1/voice/message', [
            'message' => 'ডেলিভারি চার্জ কত?',
            'language' => 'bn-BD',
        ])
            ->assertOk()
            ->assertJsonPath('intent', 'ask_general_question')
            ->assertJsonPath('status', 'executed');

        $this->postJson('/api/v1/voice/message', [
            'message' => 'How do I pay?',
            'language' => 'en-US',
        ])
            ->assertOk()
            ->assertJsonPath('intent', 'ask_general_question')
            ->assertJsonPath('status', 'executed');

        $suggest = $this->postJson('/api/v1/voice/message', [
            'message' => 'আমাকে বেশ কয়েকটা মোবাইল সাজেস্ট করো',
            'language' => 'bn-BD',
        ])->assertOk();

        $this->assertContains($suggest->json('intent'), ['search_products', 'recommend_products']);
        $this->assertNotEmpty($suggest->json('data.products'));

        $banglish = $this->postJson('/api/v1/voice/message', [
            'message' => 'amake kichu mobile dekho',
            'language' => 'en-US',
        ])
            ->assertOk()
            ->assertJsonPath('language', 'bn-BD');

        $this->assertNotEmpty($banglish->json('data.products'));
    }

    public function test_voice_assistant_can_checkout_and_confirm_order_with_saved_address(): void
    {
        $this->seed(DatabaseSeeder::class);
        $user = User::factory()->create();
        $user->addresses()->create([
            'label' => 'Home',
            'recipient_name' => $user->name,
            'phone' => '+8801712345678',
            'address_line_1' => 'House 10, Road 5, Dhanmondi',
            'city' => 'Dhaka',
            'is_default_shipping' => true,
        ]);

        $this->actingAs($user)->postJson('/api/v1/voice/message', [
            'message' => 'Show me Samsung phones',
            'language' => 'en-US',
        ])->assertOk();

        $this->actingAs($user)->postJson('/api/v1/voice/message', [
            'message' => 'Add the first one to my cart',
            'language' => 'en-US',
        ])->assertOk();

        $this->actingAs($user)->postJson('/api/v1/voice/message', [
            'message' => 'Go to checkout',
            'language' => 'en-US',
        ])
            ->assertOk()
            ->assertJsonPath('data.navigate_to', '/checkout');

        $checkoutRes = $this->actingAs($user)->postJson('/api/v1/voice/message', [
            'message' => 'Confirm order',
            'language' => 'en-US',
        ])
            ->assertOk()
            ->assertJsonPath('status', 'executed');

        $this->assertStringStartsWith('/checkout/success/', (string) $checkoutRes->json('data.navigate_to'));
        $this->assertDatabaseCount('orders', 1);
    }

    public function test_voice_assistant_collects_checkout_fields_step_by_step_for_guest(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->postJson('/api/v1/voice/message', [
            'message' => 'Show me Samsung phones',
            'language' => 'en-US',
        ])->assertOk();

        $this->postJson('/api/v1/voice/message', [
            'message' => 'Add the first one to my cart',
            'language' => 'en-US',
        ])->assertOk();

        $this->postJson('/api/v1/voice/message', [
            'message' => 'Go to checkout',
            'language' => 'en-US',
        ])
            ->assertOk()
            ->assertJsonPath('data.navigate_to', '/checkout');

        $this->postJson('/api/v1/voice/message', ['message' => 'Nion Roy', 'language' => 'en-US'])->assertOk();
        $this->postJson('/api/v1/voice/message', ['message' => '01712345678', 'language' => 'en-US'])->assertOk();
        $this->postJson('/api/v1/voice/message', ['message' => 'House 12, Banani', 'language' => 'en-US'])->assertOk();
        $this->postJson('/api/v1/voice/message', ['message' => 'Dhaka', 'language' => 'en-US'])->assertOk();

        $confirm = $this->postJson('/api/v1/voice/message', [
            'message' => 'Confirm',
            'language' => 'en-US',
        ])
            ->assertOk()
            ->assertJsonPath('status', 'executed');

        $this->assertStringStartsWith('/checkout/success/', (string) $confirm->json('data.navigate_to'));
        $this->assertDatabaseCount('orders', 1);
    }
}
