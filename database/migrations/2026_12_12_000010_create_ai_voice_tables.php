<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ai_conversations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('guest_token', 80)->nullable()->index();
            $table->string('language', 10)->default('en-US');
            $table->json('context_state')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'updated_at']);
        });

        Schema::create('ai_messages', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ai_conversation_id')->constrained()->cascadeOnDelete();
            $table->string('role', 20); // user, assistant, system
            $table->text('content');
            $table->string('language', 10)->default('en-US');
            $table->string('intent', 60)->nullable()->index();
            $table->json('structured_payload')->nullable();
            $table->timestamps();
        });

        Schema::create('ai_action_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ai_conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('intent', 60)->index();
            $table->json('parameters')->nullable();
            $table->string('status', 30)->index(); // executed, clarification_required, confirmation_required, denied, failed
            $table->text('result_summary')->nullable();
            $table->timestamps();
        });

        Schema::create('ai_action_confirmations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('ai_conversation_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('guest_token', 80)->nullable()->index();
            $table->string('token', 80)->unique();
            $table->string('intent', 60);
            $table->json('payload');
            $table->string('payload_hash', 64);
            $table->timestamp('expires_at')->index();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('ai_provider_logs', function (Blueprint $table): void {
            $table->id();
            $table->string('provider', 40)->index();
            $table->string('model', 80);
            $table->string('prompt_version', 30);
            $table->unsignedInteger('latency_ms')->default(0);
            $table->unsignedInteger('tokens_used')->default(0);
            $table->string('status', 20)->index(); // success, fallback, error
            $table->string('error_message', 255)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ai_provider_logs');
        Schema::dropIfExists('ai_action_confirmations');
        Schema::dropIfExists('ai_action_logs');
        Schema::dropIfExists('ai_messages');
        Schema::dropIfExists('ai_conversations');
    }
};
