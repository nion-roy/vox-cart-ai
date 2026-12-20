<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\ProductResource;
use App\Services\CatalogService;
use App\Services\HomeHeaderService;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function __construct(
        private readonly CatalogService $catalogService,
        private readonly HomeHeaderService $homeHeaderService,
    ) {}

    public function index(): Response
    {
        $data = $this->catalogService->getHomeData();

        return Inertia::render('Storefront/Home', [
            'featuredCategories' => CategoryResource::collection($data['featuredCategories'])->resolve(),
            'featuredProducts' => ProductResource::collection($data['featuredProducts'])->resolve(),
            'trendingProducts' => ProductResource::collection($data['trendingProducts'])->resolve(),
            'newArrivals' => ProductResource::collection($data['newArrivals'])->resolve(),
            'heroConfig' => $this->homeHeaderService->getHeroConfig(),
        ]);
    }
}
