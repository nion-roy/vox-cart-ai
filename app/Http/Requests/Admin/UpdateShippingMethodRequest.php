<?php

namespace App\Http\Requests\Admin;

use App\Models\ShippingMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateShippingMethodRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        /** @var ShippingMethod|null $shippingMethod */
        $shippingMethod = $this->route('shippingMethod');

        return [
            'shipping_zone_id' => ['nullable', 'integer', 'exists:shipping_zones,id'],
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:50', Rule::unique('shipping_methods', 'code')->ignore($shippingMethod?->id)],
            'charge' => ['required', 'numeric', 'min:0'],
            'estimated_days' => ['nullable', 'string', 'max:60'],
            'is_active' => ['boolean'],
        ];
    }
}
