<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAttributeRequest extends FormRequest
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
        $attribute = $this->route('attribute');
        $attributeId = is_object($attribute) ? $attribute->id : (int) $attribute;

        return [
            'name' => ['required', 'string', 'max:100', Rule::unique('product_attributes', 'name')->ignore($attributeId)],
            'is_active' => ['boolean'],
            'values' => ['required', 'array', 'min:1'],
            'values.*' => ['required', 'string', 'max:100'],
        ];
    }
}
