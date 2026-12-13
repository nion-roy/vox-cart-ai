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
}

export function ProductGrid({
    products,
    onAddToCart,
    addingProductId,
    viewMode = 'grid',
    columns = 5,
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
        </div>
    );
}
