import React from 'react';
import { usePage } from '@inertiajs/react';
import { formatPrice } from '@/lib/utils';
import type { PageProps } from '@/types';

interface ProductPriceProps {
    price: number;
    salePrice?: number | null;
    size?: 'sm' | 'md' | 'lg';
}

export function ProductPrice({ price, salePrice, size = 'md' }: ProductPriceProps) {
    const { app } = usePage<PageProps>().props;
    const hasDiscount = salePrice !== null && salePrice !== undefined && salePrice > 0 && salePrice < price;

    const mainClass =
        size === 'lg' ? 'text-2xl font-bold' : size === 'sm' ? 'text-sm font-semibold' : 'text-base font-bold';

    return (
        <div className="flex items-baseline gap-2">
            <span className={`${mainClass} text-foreground`}>
                {formatPrice(hasDiscount ? salePrice : price, app.currencySymbol)}
            </span>
            {hasDiscount && (
                <span className="text-xs text-muted-foreground line-through">
                    {formatPrice(price, app.currencySymbol)}
                </span>
            )}
        </div>
    );
}
