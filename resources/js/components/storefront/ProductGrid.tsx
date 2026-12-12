import React from 'react';
import { ProductCard } from '@/components/storefront/ProductCard';
import { EmptyState } from '@/components/shared/EmptyState';
import type { Product } from '@/types';

interface ProductGridProps {
    products: Product[];
    onAddToCart?: (product: Product) => void;
    addingProductId?: number | null;
}

export function ProductGrid({ products, onAddToCart, addingProductId }: ProductGridProps) {
    if (products.length === 0) {
        return (
            <EmptyState
                title="No products found"
                description="Try adjusting your search query, price range, or category filters."
            />
        );
    }

    return (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
                <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={onAddToCart}
                    adding={addingProductId === product.id}
                />
            ))}
        </div>
    );
}
