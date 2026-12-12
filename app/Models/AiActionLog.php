<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiActionLog extends Model
{
    protected $fillable = [
        'ai_conversation_id',
        'user_id',
        'intent',
        'parameters',
        'status',
        'result_summary',
    ];

    protected function casts(): array
    {
        return [
            'parameters' => 'array',
        ];
    }
}
