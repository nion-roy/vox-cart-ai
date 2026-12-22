<?php

namespace App\Providers;

use App\Repositories\AddressRepository;
use App\Repositories\AdminAttributeRepository;
use App\Repositories\AdminBrandRepository;
use App\Repositories\AdminCategoryRepository;
use App\Repositories\AdminProductRepository;
use App\Repositories\CatalogRepository;
use App\Repositories\Contracts\AddressRepositoryInterface;
use App\Repositories\Contracts\AdminAttributeRepositoryInterface;
use App\Repositories\Contracts\AdminBrandRepositoryInterface;
use App\Repositories\Contracts\AdminCategoryRepositoryInterface;
use App\Repositories\Contracts\AdminProductRepositoryInterface;
use App\Repositories\Contracts\BlogPostRepositoryInterface;
use App\Repositories\Contracts\CatalogRepositoryInterface;
use App\Repositories\Contracts\ContactMessageRepositoryInterface;
use App\Repositories\Contracts\LandingPageRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Repositories\Eloquent\BlogPostRepository;
use App\Repositories\Eloquent\ContactMessageRepository;
use App\Repositories\Eloquent\LandingPageRepository;
use App\Repositories\UserRepository;
use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(UserRepositoryInterface::class, UserRepository::class);
        $this->app->bind(AddressRepositoryInterface::class, AddressRepository::class);
        $this->app->bind(CatalogRepositoryInterface::class, CatalogRepository::class);
        $this->app->bind(AdminProductRepositoryInterface::class, AdminProductRepository::class);
        $this->app->bind(AdminAttributeRepositoryInterface::class, AdminAttributeRepository::class);
        $this->app->bind(AdminCategoryRepositoryInterface::class, AdminCategoryRepository::class);
        $this->app->bind(AdminBrandRepositoryInterface::class, AdminBrandRepository::class);
        $this->app->bind(BlogPostRepositoryInterface::class, BlogPostRepository::class);
        $this->app->bind(ContactMessageRepositoryInterface::class, ContactMessageRepository::class);
        $this->app->bind(LandingPageRepositoryInterface::class, LandingPageRepository::class);
    }
}
