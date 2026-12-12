<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Address\StoreAddressRequest;
use App\Http\Requests\Address\UpdateAddressRequest;
use App\Http\Resources\UserAddressResource;
use App\Models\UserAddress;
use App\Services\AddressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class AddressController extends Controller
{
    public function __construct(
        private readonly AddressService $addressService,
    ) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $addresses = $this->addressService->listForUser($request->user());

        return UserAddressResource::collection($addresses);
    }

    public function store(StoreAddressRequest $request): JsonResponse
    {
        $address = $this->addressService->create($request->user(), $request->validated());

        return (new UserAddressResource($address))
            ->response()
            ->setStatusCode(201);
    }

    public function update(UpdateAddressRequest $request, UserAddress $address): UserAddressResource
    {
        $updated = $this->addressService->update($request->user(), $address, $request->validated());

        return new UserAddressResource($updated);
    }

    public function destroy(Request $request, UserAddress $address): JsonResponse
    {
        Gate::authorize('delete', $address);
        $this->addressService->delete($address);

        return response()->json(['message' => 'Address deleted.']);
    }
}
