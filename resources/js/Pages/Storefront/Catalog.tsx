import React, { useEffect, useMemo, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import {
    Search,
    FolderTree,
    Tag,
    DollarSign,
    SlidersHorizontal,
    LayoutGrid,
    List,
    X,
    ChevronDown,
    ChevronUp,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { ProductGrid, ProductGridSkeleton } from '@/components/storefront/ProductGrid';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Button } from '@/components/ui/button';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
import type { BrandSummary, CategorySummary, PaginatedData, Product } from '@/types';

interface CatalogProps {
    products: PaginatedData<Product>;
    categories: CategorySummary[];
    brands: BrandSummary[];
    filters: Record<string, string | undefined>;
}

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest Arrivals' },
    { value: 'relevance', label: 'Relevance' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Highest Rated' },
    { value: 'popular', label: 'Best Selling' },
];

export default function Catalog({ products, categories = [], brands = [], filters = {} }: CatalogProps) {
    const safeFilters = filters ?? {};
    const [q, setQ] = useState(safeFilters.q ?? '');
    const [category, setCategory] = useState(safeFilters.category ?? '');
    const [brand, setBrand] = useState(safeFilters.brand ?? '');
    const [sort, setSort] = useState(safeFilters.sort ?? 'relevance');
    const [minPrice, setMinPrice] = useState(safeFilters.min_price ?? '');
    const [maxPrice, setMaxPrice] = useState(safeFilters.max_price ?? '');
    const [inStock, setInStock] = useState(safeFilters.in_stock === '1' || safeFilters.in_stock === 'true');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [isFiltering, setIsFiltering] = useState(false);
    const [items, setItems] = useState<Product[]>(products.data);
    const [totalItems, setTotalItems] = useState<number>(products.meta?.total ?? products.data.length);

    useEffect(() => {
        setItems(products.data);
        setTotalItems(products.meta?.total ?? products.data.length);
    }, [products]);

    const [availabilityOpen, setAvailabilityOpen] = useState(true);
    const [categoriesOpen, setCategoriesOpen] = useState(true);
    const [brandsOpen, setBrandsOpen] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        if (params.get('filters') === '1') {
            setMobileFiltersOpen(true);
        }
        const onOpenFilters = () => setMobileFiltersOpen(true);
        window.addEventListener('voxcart:open-filters', onOpenFilters);
        return () => window.removeEventListener('voxcart:open-filters', onOpenFilters);
    }, []);
    useLockBodyScroll(mobileFiltersOpen);

    const activeCategory = useMemo(
        () => categories.find((c) => c.slug === (safeFilters.category ?? category)),
        [categories, safeFilters.category, category]
    );

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (safeFilters.q) count += 1;
        if (safeFilters.category) count += 1;
        if (safeFilters.brand) count += 1;
        if (safeFilters.min_price) count += 1;
        if (safeFilters.max_price) count += 1;
        if (safeFilters.in_stock === '1' || safeFilters.in_stock === 'true') count += 1;
        return count;
    }, [
        safeFilters.q,
        safeFilters.category,
        safeFilters.brand,
        safeFilters.min_price,
        safeFilters.max_price,
        safeFilters.in_stock,
    ]);

    const hasMore = items.length < totalItems;
    const headingLabel = activeCategory ? activeCategory.name.toUpperCase() : 'SHOP';

    const applyFilters = (
        overrides: Record<string, string | number | boolean | undefined> = {},
        options: { preserveScroll?: boolean; onFinish?: () => void } = {}
    ) => {
        const nextInStock = overrides.in_stock !== undefined ? overrides.in_stock : inStock;
        router.get(
            '/products',
            {
                q: q || undefined,
                category: category || undefined,
                brand: brand || undefined,
                sort: sort || undefined,
                min_price: minPrice || undefined,
                max_price: maxPrice || undefined,
                per_page: safeFilters.per_page || undefined,
                in_stock: nextInStock ? 1 : undefined,
                ...overrides,
                ...(nextInStock ? { in_stock: 1 } : { in_stock: undefined }),
            },
            {
                preserveState: true,
                preserveScroll: options.preserveScroll ?? false,
                onStart: () => setIsFiltering(true),
                onFinish: () => {
                    setIsFiltering(false);
                    options.onFinish?.();
                },
            }
        );
    };

    const handleLoadMore = async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);

        try {
            const res = await axios.get<{ data: Product[]; meta?: { total?: number } }>('/products', {
                headers: {
                    Accept: 'application/json',
                },
                params: {
                    q: q || undefined,
                    category: category || undefined,
                    brand: brand || undefined,
                    sort: sort || undefined,
                    min_price: minPrice || undefined,
                    max_price: maxPrice || undefined,
                    in_stock: inStock ? 1 : undefined,
                    featured: safeFilters.featured || undefined,
                    offset: items.length,
                    load_more: 1,
                },
            });

            const fetched = Array.isArray(res.data?.data) ? res.data.data : [];
            setItems((prev) => {
                const existingIds = new Set(prev.map((p) => p.id));
                const newItems = fetched.filter((p) => !existingIds.has(p.id));
                return newItems.length > 0 ? [...prev, ...newItems] : prev;
            });
            if (typeof res.data?.meta?.total === 'number') {
                setTotalItems(res.data.meta.total);
            } else if (fetched.length === 0) {
                setTotalItems((prevTotal) => Math.min(prevTotal, items.length));
            }
        } finally {
            setLoadingMore(false);
        }
    };

    const clearFilters = () => {
        setQ('');
        setCategory('');
        setBrand('');
        setMinPrice('');
        setMaxPrice('');
        setInStock(false);
        setSort('newest');
        setMobileFiltersOpen(false);
        router.get('/products', {}, { preserveState: true });
    };

    return (
        <AppLayout title="Product Catalog">
            <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
                <Breadcrumb
                    className="mb-4"
                    items={
                        activeCategory
                            ? [
                                  { label: 'Shop', href: '/products' },
                                  { label: activeCategory.name, uppercase: true },
                              ]
                            : [{ label: 'Shop' }]
                    }
                />

                <div className="md:flex md:items-start md:gap-6">
                    {/* Desktop Left Filter Sidebar (matches reference image) */}
                    <aside className="hidden w-64 shrink-0 space-y-3 md:sticky md:top-32 md:block md:max-h-[calc(100vh-9rem)] md:overflow-y-auto md:pr-1">
                        {/* Price Range */}
                        <div className="rounded-lg border border-border bg-card p-4">
                            <h2 className="text-sm font-semibold text-foreground">Price Range</h2>
                            {(() => {
                                const PRICE_MAX_BOUND = 100000;
                                const currentMin = Math.max(0, Math.min(Number(minPrice) || 0, PRICE_MAX_BOUND));
                                const currentMax = Math.max(
                                    currentMin,
                                    Math.min(maxPrice === '' ? PRICE_MAX_BOUND : Number(maxPrice) || 0, PRICE_MAX_BOUND)
                                );
                                const minPercent = (currentMin / PRICE_MAX_BOUND) * 100;
                                const maxPercent = (currentMax / PRICE_MAX_BOUND) * 100;

                                return (
                                    <div className="relative mt-4 flex h-5 items-center">
                                        <div className="h-1.5 w-full rounded-full bg-zinc-200" />
                                        <div
                                            className="absolute h-1.5 rounded-full bg-zinc-900"
                                            style={{
                                                left: `${minPercent}%`,
                                                width: `${Math.max(0, maxPercent - minPercent)}%`,
                                            }}
                                        />
                                        <input
                                            type="range"
                                            min={0}
                                            max={PRICE_MAX_BOUND}
                                            step={100}
                                            value={currentMin}
                                            onChange={(e) => {
                                                const nextMin = Math.min(Number(e.target.value), currentMax);
                                                setMinPrice(String(nextMin));
                                            }}
                                            onMouseUp={() => applyFilters({ min_price: minPrice || undefined, page: 1 })}
                                            onTouchEnd={() => applyFilters({ min_price: minPrice || undefined, page: 1 })}
                                            aria-label="Minimum price range"
                                            className="pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-zinc-900 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-xs"
                                        />
                                        <input
                                            type="range"
                                            min={0}
                                            max={PRICE_MAX_BOUND}
                                            step={100}
                                            value={currentMax}
                                            onChange={(e) => {
                                                const nextMax = Math.max(Number(e.target.value), currentMin);
                                                setMaxPrice(String(nextMax));
                                            }}
                                            onMouseUp={() => applyFilters({ max_price: maxPrice || undefined, page: 1 })}
                                            onTouchEnd={() => applyFilters({ max_price: maxPrice || undefined, page: 1 })}
                                            aria-label="Maximum price range"
                                            className="pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-zinc-900 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-xs"
                                        />
                                    </div>
                                );
                            })()}
                            <div className="mt-3 grid grid-cols-2 gap-2">
                                <input
                                    type="number"
                                    min={0}
                                    value={minPrice}
                                    onChange={(e) => setMinPrice(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters({ page: 1 })}
                                    onBlur={() => applyFilters({ page: 1 })}
                                    placeholder="Min"
                                    aria-label="Minimum price"
                                    className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-center text-xs font-medium text-foreground focus:border-zinc-900 focus:outline-none"
                                />
                                <input
                                    type="number"
                                    min={0}
                                    value={maxPrice}
                                    onChange={(e) => setMaxPrice(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters({ page: 1 })}
                                    onBlur={() => applyFilters({ page: 1 })}
                                    placeholder="Max"
                                    aria-label="Maximum price"
                                    className="h-9 w-full rounded-md border border-border bg-background px-2.5 text-center text-xs font-medium text-foreground focus:border-zinc-900 focus:outline-none"
                                />
                            </div>
                        </div>

                        {/* Availability */}
                        <div className="rounded-lg border border-border bg-card">
                            <button
                                type="button"
                                onClick={() => setAvailabilityOpen((v) => !v)}
                                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-foreground"
                            >
                                <span>Availability</span>
                                {availabilityOpen ? (
                                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                )}
                            </button>
                            {availabilityOpen && (
                                <div className="border-t border-border px-4 py-3">
                                    <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground">
                                        <input
                                            type="checkbox"
                                            checked={inStock}
                                            onChange={(e) => {
                                                const checked = e.target.checked;
                                                setInStock(checked);
                                                applyFilters({ in_stock: checked, page: 1 });
                                            }}
                                            className="h-4 w-4 rounded-full border-zinc-300 text-zinc-900 accent-zinc-900"
                                        />
                                        <span>In Stock</span>
                                    </label>
                                </div>
                            )}
                        </div>

                        {/* Categories */}
                        <div className="rounded-lg border border-border bg-card">
                            <button
                                type="button"
                                onClick={() => setCategoriesOpen((v) => !v)}
                                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-foreground"
                            >
                                <span>Categories</span>
                                {categoriesOpen ? (
                                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                )}
                            </button>
                            {categoriesOpen && (
                                <div className="max-h-72 space-y-2 overflow-y-auto border-t border-border px-4 py-3">
                                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                                        <input
                                            type="radio"
                                            name="sidebar-category"
                                            checked={category === ''}
                                            onChange={() => {
                                                setCategory('');
                                                applyFilters({ category: undefined, page: 1 });
                                            }}
                                            className="h-3.5 w-3.5 accent-zinc-900"
                                        />
                                        <span>All Products</span>
                                    </label>
                                    {categories.map((c) => (
                                        <label
                                            key={c.id}
                                            className="flex cursor-pointer items-center justify-between gap-2 text-xs text-muted-foreground hover:text-foreground"
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <input
                                                    type="radio"
                                                    name="sidebar-category"
                                                    checked={category === c.slug}
                                                    onChange={() => {
                                                        setCategory(c.slug);
                                                        applyFilters({ category: c.slug, page: 1 });
                                                    }}
                                                    className="h-3.5 w-3.5 accent-zinc-900"
                                                />
                                                <span className={category === c.slug ? 'font-semibold text-foreground' : ''}>
                                                    {c.name}
                                                </span>
                                            </span>
                                            {typeof c.products_count === 'number' && (
                                                <span className="text-[11px] text-muted-foreground">
                                                    {c.products_count}
                                                </span>
                                            )}
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Brand */}
                        <div className="rounded-lg border border-border bg-card">
                            <button
                                type="button"
                                onClick={() => setBrandsOpen((v) => !v)}
                                className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-foreground"
                            >
                                <span>Brand</span>
                                {brandsOpen ? (
                                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                )}
                            </button>
                            {brandsOpen && (
                                <div className="max-h-60 space-y-2 overflow-y-auto border-t border-border px-4 py-3">
                                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-foreground">
                                        <input
                                            type="radio"
                                            name="sidebar-brand"
                                            checked={brand === ''}
                                            onChange={() => {
                                                setBrand('');
                                                applyFilters({ brand: undefined, page: 1 });
                                            }}
                                            className="h-3.5 w-3.5 accent-zinc-900"
                                        />
                                        <span>All Brands</span>
                                    </label>
                                    {brands.map((b) => (
                                        <label
                                            key={b.id}
                                            className="flex cursor-pointer items-center gap-2.5 text-xs text-muted-foreground hover:text-foreground"
                                        >
                                            <input
                                                type="radio"
                                                name="sidebar-brand"
                                                checked={brand === b.slug}
                                                onChange={() => {
                                                    setBrand(b.slug);
                                                    applyFilters({ brand: b.slug, page: 1 });
                                                }}
                                                className="h-3.5 w-3.5 accent-zinc-900"
                                            />
                                            <span className={brand === b.slug ? 'font-semibold text-foreground' : ''}>
                                                {b.name}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Reset Filters Button */}
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="h-10 w-full rounded-lg bg-zinc-900 text-xs font-semibold text-white transition-colors hover:bg-zinc-800"
                        >
                            Reset filters
                        </button>
                    </aside>

                    {/* Main Products Area */}
                    <div className="min-w-0 flex-1">
                        {/* Heading */}
                        <div className="mb-3 flex items-baseline gap-2">
                            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                                {headingLabel}
                            </h1>
                            <span className="text-sm text-muted-foreground">
                                - {totalItems} {totalItems === 1 ? 'item' : 'items'}
                            </span>
                        </div>

                        {/* Desktop Sort & View Bar */}
                        <div className="mb-5 hidden items-center justify-between gap-4 md:flex">
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">Sort By :</span>
                                <select
                                    aria-label="Sort products"
                                    value={sort}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSort(val);
                                        applyFilters({ sort: val, page: 1 });
                                    }}
                                    className="h-9 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground focus:border-zinc-900 focus:outline-none"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex overflow-hidden rounded-md border border-border">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    aria-label="Grid view"
                                    className={`flex h-9 w-9 items-center justify-center transition-colors ${
                                        viewMode === 'grid' ? 'bg-zinc-900 text-white' : 'bg-card text-zinc-600'
                                    }`}
                                >
                                    <LayoutGrid className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    aria-label="List view"
                                    className={`flex h-9 w-9 items-center justify-center border-l border-border transition-colors ${
                                        viewMode === 'list' ? 'bg-zinc-900 text-white' : 'bg-card text-zinc-600'
                                    }`}
                                >
                                    <List className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        {/* Mobile Controls Bar */}
                        <div className="mb-4 flex items-center justify-between gap-2 border-b border-border pb-3 md:hidden">
                            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                                <span className="shrink-0 text-xs text-muted-foreground">Sort By :</span>
                                <select
                                    aria-label="Sort products"
                                    value={sort}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setSort(val);
                                        applyFilters({ sort: val, page: 1 });
                                    }}
                                    className="box-border h-9 min-w-0 flex-1 rounded-md border border-border bg-card px-2 text-xs font-medium text-foreground focus:border-zinc-900 focus:outline-none"
                                >
                                    {SORT_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={() => setMobileFiltersOpen(true)}
                                className="relative box-border flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground"
                            >
                                <span>Filters</span>
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                {activeFilterCount > 0 && (
                                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-900 px-1 text-[10px] font-bold text-white">
                                        {activeFilterCount}
                                    </span>
                                )}
                            </button>

                            <div className="box-border flex h-9 shrink-0 overflow-hidden rounded-md border border-border">
                                <button
                                    type="button"
                                    onClick={() => setViewMode('grid')}
                                    aria-label="Grid view"
                                    className={`flex h-full w-9 items-center justify-center transition-colors ${
                                        viewMode === 'grid' ? 'bg-zinc-900 text-white' : 'bg-card text-zinc-600'
                                    }`}
                                >
                                    <LayoutGrid className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode('list')}
                                    aria-label="List view"
                                    className={`flex h-full w-9 items-center justify-center border-l border-border transition-colors ${
                                        viewMode === 'list' ? 'bg-zinc-900 text-white' : 'bg-card text-zinc-600'
                                    }`}
                                >
                                    <List className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>

                        {isFiltering ? (
                            <ProductGridSkeleton
                                count={Math.max(5, Math.min(items.length || 10, 10))}
                                viewMode={viewMode}
                            />
                        ) : (
                            <>
                                <ProductGrid products={items} viewMode={viewMode} />
                                {loadingMore && (
                                    <div className="mt-2.5">
                                        <ProductGridSkeleton
                                            count={Math.min(5, Math.max(1, totalItems - items.length))}
                                            viewMode={viewMode}
                                        />
                                    </div>
                                )}
                            </>
                        )}

                        {hasMore && !isFiltering && (
                            <div className="mt-8 flex justify-center" style={{ overflowAnchor: 'none' }}>
                                <Button
                                    type="button"
                                    size="lg"
                                    loading={loadingMore}
                                    aria-busy={loadingMore}
                                    onClick={handleLoadMore}
                                    className="rounded-full px-8 shadow-sm"
                                >
                                    <ChevronDown />
                                    {loadingMore ? 'Loading more...' : 'Load More Products'}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Mobile Filter Sheet / Drawer */}
                <div
                    className={`fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-2xs transition-opacity duration-300 ease-out md:hidden ${
                        mobileFiltersOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                    }`}
                    onClick={() => setMobileFiltersOpen(false)}
                    aria-hidden={!mobileFiltersOpen}
                >
                    <div
                        className={`max-h-[85vh] w-full overflow-y-auto rounded-t-2xl bg-card p-5 shadow-xl transition-transform duration-300 ease-out ${
                            mobileFiltersOpen ? 'translate-y-0' : 'translate-y-full'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                    >
                            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                                <h2 className="text-base font-semibold text-foreground">Filters</h2>
                                <button
                                    type="button"
                                    onClick={() => setMobileFiltersOpen(false)}
                                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                                    aria-label="Close filters"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-muted-foreground">Search</label>
                                    <Input
                                        leftIcon={Search}
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Product name, SKU, or brand..."
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                        Category
                                    </label>
                                    <SearchableSelect
                                        leftIcon={FolderTree}
                                        value={category}
                                        placeholder="All Categories"
                                        searchPlaceholder="Search category..."
                                        allowClear
                                        options={[
                                            { value: '', label: 'All Categories' },
                                            ...categories.map((c) => ({ value: c.slug, label: c.name })),
                                        ]}
                                        onChange={(val) => setCategory(val)}
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-muted-foreground">Brand</label>
                                    <SearchableSelect
                                        leftIcon={Tag}
                                        value={brand}
                                        placeholder="All Brands"
                                        searchPlaceholder="Search brand..."
                                        allowClear
                                        options={[
                                            { value: '', label: 'All Brands' },
                                            ...brands.map((b) => ({ value: b.slug, label: b.name })),
                                        ]}
                                        onChange={(val) => setBrand(val)}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                            Min Price
                                        </label>
                                        <Input
                                            type="number"
                                            leftIcon={DollarSign}
                                            value={minPrice}
                                            onChange={(e) => setMinPrice(e.target.value)}
                                            placeholder="0"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                            Max Price
                                        </label>
                                        <Input
                                            type="number"
                                            leftIcon={DollarSign}
                                            value={maxPrice}
                                            onChange={(e) => setMaxPrice(e.target.value)}
                                            placeholder="Any price"
                                        />
                                    </div>
                                </div>

                                <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-foreground">
                                    <input
                                        type="checkbox"
                                        checked={inStock}
                                        onChange={(e) => setInStock(e.target.checked)}
                                        className="h-4 w-4 accent-zinc-900"
                                    />
                                    <span>In Stock only</span>
                                </label>
                            </div>

                            <div className="mt-6 flex gap-3">
                                <Button type="button" variant="outline" className="flex-1" onClick={clearFilters}>
                                    Clear All
                                </Button>
                                <Button
                                    type="button"
                                    className="flex-1"
                                    onClick={() => {
                                        setMobileFiltersOpen(false);
                                        applyFilters({ page: 1 });
                                    }}
                                >
                                    Apply Filters
                                </Button>
                            </div>
                        </div>
                    </div>
            </div>
        </AppLayout>
    );
}
