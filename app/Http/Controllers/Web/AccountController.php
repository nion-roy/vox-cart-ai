<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\UpdateProfileRequest;
use App\Http\Requests\Address\StoreAddressRequest;
use App\Http\Requests\Address\UpdateAddressRequest;
use App\Http\Resources\UserAddressResource;
use App\Models\UserAddress;
use App\Services\AccountService;
use App\Services\AddressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function __construct(
        private readonly AddressService $addressService,
        private readonly AccountService $accountService,
    ) {}

    public function addresses(Request $request): Response
    {
        $addresses = $this->addressService->listForUser($request->user());

        return Inertia::render('Customer/Addresses', [
            'addresses' => UserAddressResource::collection($addresses)->resolve(),
        ]);
    }

    public function storeAddress(StoreAddressRequest $request): JsonResponse
    {
        $address = $this->addressService->create($request->user(), $request->validated());

        return response()->json([
            'data' => (new UserAddressResource($address))->resolve(),
        ], 201);
    }

    public function updateAddress(UpdateAddressRequest $request, UserAddress $address): JsonResponse
    {
        $updated = $this->addressService->update($request->user(), $address, $request->validated());

        return response()->json([
            'data' => (new UserAddressResource($updated))->resolve(),
        ]);
    }

    public function destroyAddress(UserAddress $address): JsonResponse
    {
        Gate::authorize('delete', $address);
        $this->addressService->delete($address);

        return response()->json(['message' => 'Address deleted.']);
    }

    public function profile(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('Customer/Profile', [
            'user' => [
                ...$user->only(['id', 'name', 'email', 'phone', 'preferred_language']),
                'avatar_url' => $user->avatar_url,
            ],
        ]);
    }

    public function updateProfile(UpdateProfileRequest $request): RedirectResponse
    {
        $this->accountService->updateProfile($request->user(), $request->validated());

        return back()->with('success', 'Profile updated.');
    }
}
