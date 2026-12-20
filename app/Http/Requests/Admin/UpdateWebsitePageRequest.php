<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateWebsitePageRequest extends FormRequest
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
            'title' => ['required', 'string', 'max:160'],
            'subtitle' => ['nullable', 'string', 'max:320'],
            'content' => ['nullable', 'string', 'max:20000'],
            'support_email' => ['nullable', 'email', 'max:120'],
            'posts' => ['nullable', 'array', 'max:20'],
            'posts.*.id' => ['required_with:posts', 'integer'],
            'posts.*.title' => ['required_with:posts', 'string', 'max:180'],
            'posts.*.excerpt' => ['required_with:posts', 'string', 'max:500'],
            'posts.*.tag' => ['required_with:posts', 'string', 'max:40'],
            'posts.*.date' => ['required_with:posts', 'string', 'max:40'],
        ];
    }
}
