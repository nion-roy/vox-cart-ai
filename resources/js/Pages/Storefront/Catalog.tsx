import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Search, FolderTree, Tag, ArrowUpDown, DollarSign } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { ProductGrid } from '@/components/storefront/ProductGrid';
import { Pagination } from '@/components/shared/Pagination';
import { Input } from '@/components/ui/input';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Button } from '@/components/ui/button';
import type { BrandSummary, CategorySummary, PaginatedData, Product } from '@/types';

interface CatalogProps {
    products: PaginatedData<Product>;
    categories: CategorySummary[];
    brands: BrandSummary[];
    filters: Record<string, string | undefined>;
}

export default function Catalog({ products, categories = [], brands = [], filters = {} }: CatalogProps) {
    const safeFilters = filters ?? {};
    const [q, setQ] = useState(safeFilters.q ?? '');
    const [category, setCategory] = useState(safeFilters.category ?? '');
    const [brand, setBrand] = useState(safeFilters.brand ?? '');
    const [sort, setSort] = useState(safeFilters.sort ?? 'relevance');
    const [maxPrice, setMaxPrice] = useState(safeFilters.max_price ?? '');

    const applyFilters = (overrides: Record<string, string | number | undefined> = {}) => {
        router.get(
            '/products',
            {
                q: q || undefined,
                category: category || undefined,
                brand: brand || undefined,
                sort: sort || undefined,
                max_price: maxPrice || undefined,
                ...overrides,
            },
            { preserveState: true }
        );
    };

    return (
        <AppLayout title="Product Catalog">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-end">
                    <div className="flex-1">
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Search</label>
                        <Input
                            leftIcon={Search}
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Product name, SKU, or brand..."
                        />
                    </div>
                    <div className="w-full sm:w-48">
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Category</label>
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
                    <div className="w-full sm:w-44">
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
                    <div className="w-full sm:w-36">
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Max Price</label>
                        <Input
                            type="number"
                            leftIcon={DollarSign}
                            value={maxPrice}
                            onChange={(e) => setMaxPrice(e.target.value)}
                            placeholder="Any price"
                        />
                    </div>
                    <div className="w-full sm:w-48">
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Sort By</label>
                        <SearchableSelect
                            leftIcon={ArrowUpDown}
                            value={sort}
                            placeholder="Relevance"
                            searchPlaceholder="Search sort..."
                            options={[
                                { value: 'relevance', label: 'Relevance' },
                                { value: 'price_asc', label: 'Price: Low to High' },
                                { value: 'price_desc', label: 'Price: High to Low' },
                                { value: 'rating', label: 'Highest Rated' },
                                { value: 'popular', label: 'Best Selling' },
                                { value: 'newest', label: 'Newest' },
                            ]}
                            onChange={(val) => {
                                setSort(val);
                                applyFilters({ sort: val });
                            }}
                        />
                    </div>
                    <Button type="button" onClick={() => applyFilters({ page: 1 })}>
                        Filter
                    </Button>
                </div>

                <ProductGrid products={products.data} />

                <div className="mt-8">
                    <Pagination
                        currentPage={products.meta.current_page}
                        lastPage={products.meta.last_page}
                        onPageChange={(page) => applyFilters({ page })}
                    />
                </div>
            </div>
        </AppLayout>
    );
}
