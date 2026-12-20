<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateHomeHeaderRequest extends FormRequest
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
            'slides' => ['required', 'array', 'min:1', 'max:6'],
            'slides.*.badge' => ['required', 'string', 'max:80'],
            'slides.*.title' => ['required', 'string', 'max:180'],
            'slides.*.subtitle' => ['required', 'string', 'max:320'],
            'slides.*.ctaLabel' => ['required', 'string', 'max:60'],
            'slides.*.ctaHref' => ['required', 'string', 'max:255'],
            'slides.*.secondaryVoice' => ['boolean'],
            'slides.*.gradient' => ['required', 'string', 'max:120'],
            'slides.*.productSource' => ['required', 'in:featured,trending,new_arrivals'],
            'promo_cards' => ['required', 'array'],
            'promo_cards.voice.mode' => ['required', 'in:text,image,video'],
            'promo_cards.voice.mediaUrl' => ['nullable', 'string', 'max:500'],
            'promo_cards.voice.badge' => ['nullable', 'string', 'max:40'],
            'promo_cards.voice.title' => ['nullable', 'string', 'max:80'],
            'promo_cards.voice.subtitle' => ['nullable', 'string', 'max:200'],
            'promo_cards.deals.mode' => ['required', 'in:text,image,video'],
            'promo_cards.deals.mediaUrl' => ['nullable', 'string', 'max:500'],
            'promo_cards.deals.badge' => ['nullable', 'string', 'max:40'],
            'promo_cards.deals.title' => ['nullable', 'string', 'max:80'],
            'promo_cards.deals.href' => ['nullable', 'string', 'max:255'],
            'promo_cards.deals.highlights' => ['nullable', 'array', 'max:3'],
            'promo_cards.deals.highlights.*' => ['string', 'max:40'],
        ];
    }
}
