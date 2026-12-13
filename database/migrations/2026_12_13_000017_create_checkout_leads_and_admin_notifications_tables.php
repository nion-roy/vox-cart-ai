<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('checkout_leads', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('guest_token', 80)->nullable()->index();
            $table->string('customer_name', 120)->nullable();
            $table->string('customer_phone', 30)->index();
            $table->string('customer_email', 150)->nullable();
            $table->string('address_line_1', 255)->nullable();
            $table->string('district', 100)->nullable();
            $table->string('city', 100)->nullable();
            $table->json('cart_items')->nullable();
            $table->decimal('cart_total', 12, 2)->default(0);
            $table->string('status', 30)->default('incomplete')->index();
            $table->foreignId('converted_order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->timestamp('last_activity_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('admin_notifications', function (Blueprint $table): void {
            $table->id();
            $table->string('type', 40)->index();
            $table->string('title', 180);
            $table->text('message');
            $table->json('payload')->nullable();
            $table->string('link', 255)->nullable();
            $table->boolean('is_read')->default(false)->index();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_notifications');
        Schema::dropIfExists('checkout_leads');
    }
};
