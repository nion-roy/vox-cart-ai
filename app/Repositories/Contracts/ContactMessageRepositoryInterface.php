<?php

namespace App\Repositories\Contracts;

use App\Models\ContactMessage;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface ContactMessageRepositoryInterface
{
    public function paginateAdmin(string $search = '', string $status = '', int $perPage = 10): LengthAwarePaginator;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): ContactMessage;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(ContactMessage $message, array $data): ContactMessage;

    public function delete(ContactMessage $message): void;
}
