<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class BulkUpdateOrdersRequest extends FormRequest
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
            'order_ids' => ['required', 'array', 'min:1'],
            'order_ids.*' => ['integer', 'exists:orders,id'],
            'action' => ['required', 'in:status,payment_status,courier'],
            'status' => ['required_if:action,status', 'nullable', 'in:pending,confirmed,processing,packed,shipped,out_for_delivery,delivered,cancelled,returned,refunded'],
            'payment_status' => ['required_if:action,payment_status', 'nullable', 'in:unpaid,paid,failed,refunded'],
            'courier_name' => ['required_if:action,courier', 'nullable', 'string', 'max:100'],
            'mark_shipped' => ['nullable', 'boolean'],
        ];
    }
}
