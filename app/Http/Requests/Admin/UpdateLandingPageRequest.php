<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateLandingPageRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:180'],
            'slug' => ['nullable', 'string', 'max:180'],
            'meta_description' => ['nullable', 'string', 'max:320'],
            'is_published' => ['boolean'],
            'sections' => ['required', 'array', 'min:1', 'max:15'],
            'sections.*.id' => ['required', 'string', 'max:60'],
            'sections.*.type' => ['required', 'in:brand_header,video_hero,hero,features,offer,image_text,testimonials,faq,cta,divider,package_order'],
            'sections.*.data' => ['required', 'array'],
        ];
    }
}
