<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\OtpService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthAndCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_home_and_catalog_search_work_with_seeded_data(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->get('/')->assertOk();
        $this->get('/products')->assertOk();
        $this->getJson('/api/v1/products/search?q=Samsung')
            ->assertOk()
            ->assertJsonFragment(['name' => 'Samsung Galaxy A55 5G']);
    }

    public function test_customer_can_register_and_cannot_access_admin(): void
    {
        $this->seed(DatabaseSeeder::class);

        $response = $this->post('/register', [
            'name' => 'Test Customer',
            'phone' => '+8801799999999',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
        ]);

        $response->assertRedirect('/');
        $this->assertAuthenticated();

        $this->get('/admin')->assertForbidden();
    }

    public function test_customer_can_login_with_phone_and_reset_password_with_5_digit_otp(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/register', [
            'name' => 'Phone User',
            'phone' => '01755555555',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
        ])->assertRedirect('/');

        $this->post('/logout')->assertRedirect('/');

        $this->post('/login', [
            'email' => '01755555555',
            'password' => 'Secret1234',
        ])->assertRedirect('/');

        $this->post('/logout')->assertRedirect('/');

        $this->post('/forgot-password/send-otp', ['phone' => '01755555555'])->assertSessionHas('success');

        // Immediate resend before 120 seconds must be blocked
        $this->post('/forgot-password/send-otp', ['phone' => '01755555555'])->assertSessionHasErrors('phone');

        // After 120-second cooldown, a new OTP can be sent
        $this->travel(121)->seconds();
        $otp = app(OtpService::class)->sendPasswordResetOtp('01755555555');
        $this->assertSame(5, strlen($otp));

        $this->post('/forgot-password/reset-otp', [
            'phone' => '01755555555',
            'otp' => $otp,
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ])->assertSessionHas('success');

        $this->post('/login', [
            'email' => '01755555555',
            'password' => 'NewSecret123',
        ])->assertRedirect('/');
        $this->assertAuthenticated();
    }

    public function test_expired_otp_cannot_reset_password(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/register', [
            'name' => 'Expiry User',
            'phone' => '01766666666',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
        ])->assertRedirect('/');
        $this->post('/logout')->assertRedirect('/');

        $otp = app(OtpService::class)->sendPasswordResetOtp('01766666666');
        $this->travel(6)->minutes();

        $this->post('/forgot-password/reset-otp', [
            'phone' => '01766666666',
            'otp' => $otp,
            'password' => 'NewSecret123',
            'password_confirmation' => 'NewSecret123',
        ])->assertSessionHasErrors('otp');
    }

    public function test_forgot_password_blocks_for_24_hours_after_3_failed_attempts_and_auto_reactivates(): void
    {
        $this->seed(DatabaseSeeder::class);

        $this->post('/register', [
            'name' => 'Lockout User',
            'phone' => '01777777777',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
        ])->assertRedirect('/');
        $this->post('/logout')->assertRedirect('/');

        $otp = app(OtpService::class)->sendPasswordResetOtp('01777777777');
        $wrongOtp = $otp === '12345' ? '54321' : '12345';

        for ($i = 0; $i < 3; $i++) {
            $this->post('/forgot-password/reset-otp', [
                'phone' => '01777777777',
                'otp' => $wrongOtp,
                'password' => 'NewSecret123',
                'password_confirmation' => 'NewSecret123',
            ])->assertSessionHasErrors('otp');
        }

        // Blocked for 24 hours: cannot send new OTP even after 120s cooldown
        $this->travel(121)->seconds();
        $this->post('/forgot-password/send-otp', ['phone' => '01777777777'])->assertSessionHasErrors('phone');

        // Auto-reactivates after 24 hours
        $this->travel(24)->hours();
        $this->post('/forgot-password/send-otp', ['phone' => '01777777777'])->assertSessionHas('success');
    }

    public function test_admin_can_access_admin_dashboard(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::query()->where('email', 'admin@voxcart.ai')->firstOrFail();

        $routes = [
            '/admin',
            '/admin/products',
            '/admin/categories',
            '/admin/brands',
            '/admin/inventory',
            '/admin/orders',
            '/admin/customers',
            '/admin/coupons',
            '/admin/payments',
            '/admin/shipping',
            '/admin/ai',
            '/admin/settings',
        ];

        foreach ($routes as $route) {
            $this->actingAs($admin)->get($route)->assertOk();
        }
    }
}
