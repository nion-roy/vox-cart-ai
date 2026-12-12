<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->unsignedTinyInteger('forgot_password_attempts')->default(0)->after('last_login_at');
            $table->timestamp('forgot_password_blocked_until')->nullable()->index()->after('forgot_password_attempts');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex(['forgot_password_blocked_until']);
            $table->dropColumn(['forgot_password_attempts', 'forgot_password_blocked_until']);
        });
    }
};
