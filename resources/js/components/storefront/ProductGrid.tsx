import React from 'react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { EmptyState } from '@/components/shared/EmptyState';
import type { Product } from '@/types';

interface ProductGridProps {
    products: Product[];
    onAddToCart?: (product: Product) => void;
    addingProductId?: number | null;
    viewMode?: 'grid' | 'list';
    columns?: 4 | 5 | 6;
    loadingMoreCount?: number;
}

export function ProductGrid({
    products,
    onAddToCart,
    addingProductId,
    viewMode = 'grid',
    columns = 5,
    loadingMoreCount = 0,
}: ProductGridProps) {
    if (products.length === 0) {
        return (
            <EmptyState
                title="No products found"
                description="Try adjusting your search query, price range, or category filters."
            />
        );
    }

    const gridColsClass =
        columns === 6
            ? 'grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-6'
            : columns === 4
              ? 'grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-4'
              : 'grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-5';

    return (
        <div className={viewMode === 'list' ? 'grid grid-cols-1 gap-2' : gridColsClass}>
            {products.map((product) => (
                <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                    adding={addingProductId === product.id}
                    viewMode={viewMode}
                />
            ))}
            {loadingMoreCount > 0 &&
                Array.from({ length: loadingMoreCount }).map((_, idx) =>
                    viewMode === 'list' ? (
                        <div
                            key={`skeleton-${idx}`}
                            aria-hidden="true"
                            className="flex animate-pulse items-center gap-3 rounded-xl border border-border bg-card p-3"
                        >
                            <div className="h-20 w-20 shrink-0 rounded-lg bg-muted" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3 w-20 rounded bg-muted" />
                                <div className="h-4 w-2/3 rounded bg-muted" />
                                <div className="h-4 w-24 rounded bg-muted" />
                            </div>
                            <div className="h-8 w-24 shrink-0 rounded-lg bg-muted" />
                        </div>
                    ) : (
                        <div
                            key={`skeleton-${idx}`}
                            aria-hidden="true"
                            className="flex animate-pulse flex-col overflow-hidden rounded-xl border border-border bg-card p-2.5"
                        >
                            <div className="aspect-square w-full rounded-lg bg-muted" />
                            <div className="mt-2.5 space-y-2">
                                <div className="h-2.5 w-16 rounded bg-muted" />
                                <div className="h-3.5 w-4/5 rounded bg-muted" />
                                <div className="h-4 w-20 rounded bg-muted" />
                                <div className="mt-2 h-8 w-full rounded-lg bg-muted" />
                            </div>
                        </div>
                    )
                )}
        </div>
    );
}

interface ProductGridSkeletonProps {
    count?: number;
    viewMode?: 'grid' | 'list';
    columns?: 4 | 5 | 6;
}

export function ProductGridSkeleton({
    count = 5,
    viewMode = 'grid',
    columns = 5,
}: ProductGridSkeletonProps) {
    const gridColsClass =
        columns === 6
            ? 'grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-6'
            : columns === 4
              ? 'grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-4'
              : 'grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-5';

    return (
        <div className={viewMode === 'list' ? 'grid grid-cols-1 gap-2' : gridColsClass} aria-hidden="true">
            {Array.from({ length: count }).map((_, idx) =>
                viewMode === 'list' ? (
                    <div
                        key={idx}
                        className="flex animate-pulse items-center gap-3 rounded-xl border border-border bg-card p-3"
                    >
                        <div className="h-20 w-20 shrink-0 rounded-lg bg-muted" />
                        <div className="flex-1 space-y-2">
                            <div className="h-3 w-20 rounded bg-muted" />
                            <div className="h-4 w-2/3 rounded bg-muted" />
                            <div className="h-4 w-24 rounded bg-muted" />
                        </div>
                        <div className="h-8 w-24 shrink-0 rounded-lg bg-muted" />
                    </div>
                ) : (
                    <div
                        key={idx}
                        className="flex animate-pulse flex-col overflow-hidden rounded-xl border border-border bg-card p-2.5"
                    >
                        <div className="aspect-square w-full rounded-lg bg-muted" />
                        <div className="mt-2.5 space-y-2">
                            <div className="h-2.5 w-16 rounded bg-muted" />
                            <div className="h-3.5 w-4/5 rounded bg-muted" />
                            <div className="h-4 w-20 rounded bg-muted" />
                            <div className="mt-2 h-8 w-full rounded-lg bg-muted" />
                        </div>
                    </div>
                )
            )}
        </div>
    );
}
