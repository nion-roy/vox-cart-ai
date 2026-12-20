<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateOrderStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', 'in:pending,confirmed,processing,packed,shipped,out_for_delivery,delivered,cancelled,returned,refunded'],
            'note' => ['nullable', 'string', 'max:255'],
        ];
    }
}
