<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserAddressResource;
use App\Services\AddressService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function __construct(
        private readonly AddressService $addressService,
    ) {}

    public function addresses(Request $request): Response
    {
        $addresses = $this->addressService->listForUser($request->user());

        return Inertia::render('Customer/Addresses', [
            'addresses' => UserAddressResource::collection($addresses)->resolve(),
        ]);
    }

    public function profile(Request $request): Response
    {
        return Inertia::render('Customer/Profile', [
            'user' => $request->user()->only(['id', 'name', 'email', 'phone', 'preferred_language']),
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'preferred_language' => ['required', 'in:en,bn'],
        ]);

        $request->user()->update($validated);

        return back()->with('success', 'Profile updated.');
    }
}
