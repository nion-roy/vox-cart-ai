<?php

namespace App\Providers;

use App\Repositories\AddressRepository;
use App\Repositories\CatalogRepository;
use App\Repositories\Contracts\AddressRepositoryInterface;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Repositories\UserRepository;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(UserRepositoryInterface::class, UserRepository::class);
        $this->app->bind(AddressRepositoryInterface::class, AddressRepository::class);
        $this->app->bind(CatalogRepositoryInterface::class, CatalogRepository::class);
    }
}
