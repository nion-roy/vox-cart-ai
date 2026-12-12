import React from 'react';
import { Link } from '@inertiajs/react';
import { ShoppingCart, PackageCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProductPrice } from '@/components/storefront/ProductPrice';
import { ProductRating } from '@/components/storefront/ProductRating';
import type { Product } from '@/types';

interface ProductCardProps {
    product: Product;
    onAddToCart?: (product: Product) => void;
    adding?: boolean;
}

export function ProductCard({ product, onAddToCart, adding = false }: ProductCardProps) {
    const inStock = product.available_stock > 0;
    const discountPercent =
        product.sale_price && product.sale_price < product.price
            ? Math.round(((product.price - product.sale_price) / product.price) * 100)
            : 0;

    return (
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:shadow-md">
            <Link href={`/products/${product.slug}`} className="relative aspect-4/3 overflow-hidden bg-slate-100">
                {product.primary_image ? (
                    <img
                        src={product.primary_image}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
                        No image
                    </div>
                )}

                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {discountPercent > 0 && <Badge variant="destructive">-{discountPercent}%</Badge>}
                    {product.is_featured && <Badge>Featured</Badge>}
                </div>
            </Link>

            <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{product.brand?.name ?? product.category?.name ?? 'VoxCart'}</span>
                    <ProductRating rating={product.rating_avg} reviewsCount={product.reviews_count} />
                </div>

                <Link
                    href={`/products/${product.slug}`}
                    className="mt-1.5 line-clamp-2 text-sm font-semibold text-foreground hover:text-primary"
                >
                    {product.name}
                </Link>

                {product.short_description && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{product.short_description}</p>
                )}

                <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between gap-2">
                        <ProductPrice price={product.price} salePrice={product.sale_price} />
                        <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                            {inStock ? (
                                <>
                                    <PackageCheck className="h-3.5 w-3.5" /> In stock
                                </>
                            ) : (
                                <span className="text-red-600">Out of stock</span>
                            )}
                        </span>
                    </div>

                    {onAddToCart && (
                        <Button
                            type="button"
                            size="sm"
                            className="mt-3 w-full"
                            disabled={!inStock || adding}
                            onClick={() => onAddToCart(product)}
                        >
                            <ShoppingCart className="h-4 w-4" />
                            {adding ? 'Adding...' : inStock ? 'Add to Cart' : 'Unavailable'}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}
