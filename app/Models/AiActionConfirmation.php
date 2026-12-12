<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiActionConfirmation extends Model
{
    protected $fillable = [
        'ai_conversation_id',
        'user_id',
        'guest_token',
        'token',
        'intent',
        'payload',
        'payload_hash',
        'expires_at',
        'confirmed_at',
    ];

    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'expires_at' => 'datetime',
            'confirmed_at' => 'datetime',
        ];
    }
}
