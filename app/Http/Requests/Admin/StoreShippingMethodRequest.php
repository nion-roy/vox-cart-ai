<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreShippingMethodRequest extends FormRequest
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
            'shipping_zone_id' => ['nullable', 'integer', 'exists:shipping_zones,id'],
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:50', 'unique:shipping_methods,code'],
            'charge' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:60'],
            'is_active' => ['boolean'],
        ];
    }
}
