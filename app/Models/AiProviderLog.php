<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiProviderLog extends Model
{
    protected $fillable = [
        'provider',
        'model',
        'prompt_version',
        'latency_ms',
        'tokens_used',
        'status',
        'error_message',
    ];
}
