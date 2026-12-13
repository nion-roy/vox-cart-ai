<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Order */
class OrderResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'customer_name' => $this->customer_name,
            'customer_email' => $this->customer_email,
            'customer_phone' => $this->customer_phone,
            'status' => $this->status,
            'payment_status' => $this->payment_status,
            'payment_method' => $this->payment_method,
            'coupon_code' => $this->coupon_code,
            'subtotal' => (float) $this->subtotal,
            'discount_amount' => (float) $this->discount_amount,
            'shipping_charge' => (float) $this->shipping_charge,
            'tax_amount' => (float) $this->tax_amount,
            'grand_total' => (float) $this->grand_total,
            'notes' => $this->notes,
            'created_at' => $this->created_at?->toIso8601String(),
            'items' => $this->whenLoaded('items', fn () => $this->items->map(fn ($item) => [
                'id' => $item->id,
                'product_id' => $item->product_id,
                'product_slug' => $item->relationLoaded('product') ? $item->product?->slug : null,
                'product_name' => $item->product_name,
                'sku' => $item->sku,
                'variant_name' => $item->variant_name,
                'unit_price' => (float) $item->unit_price,
                'quantity' => (int) $item->quantity,
                'line_total' => (float) $item->line_total,
            ])),
            'addresses' => $this->whenLoaded('addresses', fn () => $this->addresses->map(fn ($addr) => [
                'type' => $addr->type,
                'recipient_name' => $addr->recipient_name,
                'phone' => $addr->phone,
                'address_line_1' => $addr->address_line_1,
                'area' => $addr->area,
                'city' => $addr->city,
                'country' => $addr->country,
            ])),
            'status_histories' => $this->whenLoaded('statusHistories', fn () => $this->statusHistories->map(fn ($h) => [
                'from_status' => $h->from_status,
                'to_status' => $h->to_status,
                'note' => $h->note,
                'created_at' => $h->created_at?->toIso8601String(),
            ])),
            'shipment' => $this->whenLoaded('shipment', fn () => $this->shipment ? [
                'courier_name' => $this->shipment->courier_name,
                'tracking_number' => $this->shipment->tracking_number,
                'status' => $this->shipment->status,
                'shipped_at' => $this->shipment->shipped_at?->toIso8601String(),
                'delivered_at' => $this->shipment->delivered_at?->toIso8601String(),
            ] : null),
        ];
    }
}
