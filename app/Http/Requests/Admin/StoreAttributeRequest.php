<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreAttributeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', 'unique:product_attributes,name'],
            'is_active' => ['boolean'],
            'values' => ['required', 'array', 'min:1'],
            'values.*' => ['required', 'string', 'max:100'],
        ];
    }
}
