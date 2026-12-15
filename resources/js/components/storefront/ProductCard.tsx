import React, { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import { CalendarClock, Eye, Heart, Loader2, ShoppingCart, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormModal } from '@/components/shared/FormModal';
import { ProductPrice } from '@/components/storefront/ProductPrice';
import { VariantSelector } from '@/components/storefront/VariantSelector';
import { useToast } from '@/components/shared/ToastProvider';
import { readWishlistIds, readWishlistItems, writeWishlist } from '@/lib/wishlist';
import type { Product, ProductVariant } from '@/types';

interface ProductCardProps {
    product: Product;
    onAddToCart?: (product: Product) => void;
    adding?: boolean;
    viewMode?: 'grid' | 'list';
}

export function ProductCard({
    product,
    onAddToCart,
    adding: externalAdding = false,
    viewMode = 'grid',
}: ProductCardProps) {
    const { toast } = useToast();
    const [internalAdding, setInternalAdding] = useState(false);
    const [buyingNow, setBuyingNow] = useState(false);
    const [wishlisted, setWishlisted] = useState(false);
    const [buyNowModalOpen, setBuyNowModalOpen] = useState(false);
    const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);

    useEffect(() => {
        setWishlisted(readWishlistIds().includes(product.id));
        if (typeof window === 'undefined') return;
        const onWishlistUpdated = () => {
            setWishlisted(readWishlistIds().includes(product.id));
        };
        window.addEventListener('voxcart:wishlist-updated', onWishlistUpdated);
        return () => window.removeEventListener('voxcart:wishlist-updated', onWishlistUpdated);
    }, [product.id]);

    const adding = externalAdding || internalAdding;
    const isPreorder = Boolean(product.is_preorder);
    const todayIso = new Date().toISOString().slice(0, 10);
    const isPreorderExpired = Boolean(
        isPreorder && product.preorder_release_date && product.preorder_release_date < todayIso
    );
    const inStock = product.available_stock > 0;
    const variants: ProductVariant[] = product.variants ?? [];
    const hasOptions = variants.length > 0;
    const isVariableWithoutVariants = (product as Product & { product_type?: string }).product_type === 'variable' && !hasOptions;
    const activeBuyNowVariant =
        variants.find((v) => v.id === selectedVariantId) ??
        variants.find((v) => v.available_stock > 0) ??
        variants[0] ??
        null;
    const discountPercent =
        product.sale_price && product.sale_price < product.price
            ? Math.round(((product.price - product.sale_price) / product.price) * 100)
            : 0;
    const categoryLabel = product.category?.name ?? product.brand?.name ?? 'PRODUCT';

    const handleToggleWishlist = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const currentIds = readWishlistIds();
        const currentItems = readWishlistItems();
        const exists = currentIds.includes(product.id);
        const nextItems = exists
            ? currentItems.filter((item) => item.id !== product.id)
            : [
                  ...currentItems.filter((item) => item.id !== product.id),
                  {
                      id: product.id,
                      name: product.name,
                      slug: product.slug,
                      price: product.price,
                      sale_price: product.sale_price,
                      primary_image: product.primary_image ?? null,
                      category_name: product.category?.name ?? product.brand?.name ?? null,
                      available_stock: product.available_stock,
                      default_variant_id: product.variants?.[0]?.id ?? null,
                  },
              ];

        writeWishlist(nextItems);
        setWishlisted(!exists);
        toast(
            exists ? 'Removed from wishlist' : 'Saved to wishlist',
            exists ? `${product.name} removed from wishlist.` : `${product.name} saved to wishlist (2h).`,
            'info'
        );
    };

    const openQuickViewModal = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('voxcart:quick-view', { detail: { product } }));
        }
    };

    const executeCartAction = async (mode: 'cart' | 'buy_now', variantId: number | null) => {
        if (mode === 'buy_now') {
            setBuyingNow(true);
        } else {
            setInternalAdding(true);
        }

        try {
            const res = await axios.post('/cart-api/items', {
                product_id: product.id,
                product_variant_id: variantId,
                quantity: 1,
            });
            const updatedCart = res.data?.data ?? res.data;
            if (typeof window !== 'undefined') {
                window.dispatchEvent(
                    new CustomEvent('voxcart:cart-updated', {
                        detail:
                            typeof updatedCart?.items_count === 'number'
                                ? { items_count: updatedCart.items_count }
                                : { delta: 1 },
                    })
                );
            }

            if (mode === 'buy_now') {
                router.visit('/checkout');
                return;
            }

            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('voxcart:open-cart'));
            }
            toast('Added to cart', `${product.name} added to your cart.`, 'success');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? (mode === 'buy_now' ? 'Could not proceed to checkout.' : 'Could not add item to cart.')
                : mode === 'buy_now'
                  ? 'Could not proceed to checkout.'
                  : 'Could not add item to cart.';
            toast(mode === 'buy_now' ? 'Checkout error' : 'Cart error', msg, 'error');
        } finally {
            setInternalAdding(false);
            setBuyingNow(false);
        }
    };

    const handleQuickAddToCart = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!inStock || adding || buyingNow) return;

        if (hasOptions) {
            openQuickViewModal();
            return;
        }

        if (isVariableWithoutVariants) {
            router.visit(`/products/${product.slug}`);
            return;
        }

        if (onAddToCart) {
            onAddToCart(product);
            return;
        }

        await executeCartAction('cart', null);
    };

    const handleBuyNow = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!inStock || adding || buyingNow) return;

        if (hasOptions) {
            const firstAvailable = variants.find((v) => v.available_stock > 0) ?? variants[0] ?? null;
            setSelectedVariantId(firstAvailable ? firstAvailable.id : null);
            setBuyNowModalOpen(true);
            return;
        }

        if (isVariableWithoutVariants) {
            router.visit(`/products/${product.slug}`);
            return;
        }

        await executeCartAction('buy_now', null);
    };

    const handleQuickView = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('voxcart:quick-view', { detail: { product } }));
        }
    };

    if (viewMode === 'list') {
        return (
            <div className="group flex items-center gap-3 rounded-xl border border-border bg-card p-2.5 transition-all hover:shadow-md sm:gap-4 sm:p-3">
                <Link
                    href={`/products/${product.slug}`}
                    className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 sm:h-28 sm:w-28"
                >
                    <img
                        src={product.primary_image || '/images/product-placeholder.svg'}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {discountPercent > 0 && (
                        <Badge variant="destructive" className="absolute left-1.5 top-1.5 px-1.5 py-0 text-[10px]">
                            -{discountPercent}%
                        </Badge>
                    )}
                </Link>

                <div className="min-w-0 flex-1">
                    <div className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {categoryLabel}
                    </div>
                    <Link
                        href={`/products/${product.slug}`}
                        className="mt-0.5 block truncate text-sm font-semibold text-foreground hover:text-primary"
                    >
                        {product.name}
                    </Link>
                    <div className="mt-1">
                        <ProductPrice price={product.price} salePrice={product.sale_price} size="sm" />
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground">
                        {hasOptions ? (
                            'Options available'
                        ) : inStock ? (
                            <span className="text-emerald-700">In stock</span>
                        ) : (
                            <span className="text-red-600">Out of stock</span>
                        )}
                    </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-2">
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={handleQuickView}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-zinc-600 transition-colors hover:bg-muted"
                            aria-label={`Quick view ${product.name}`}
                        >
                            <Eye className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={handleToggleWishlist}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background text-zinc-600 transition-colors hover:bg-muted"
                            aria-label={`Save ${product.name} to wishlist`}
                        >
                            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                        </button>
                    </div>
                    {isPreorder ? (
                        <Button
                            type="button"
                            size="sm"
                            disabled={isPreorderExpired || buyingNow}
                            loading={buyingNow}
                            onClick={handleBuyNow}
                            className="h-8 bg-amber-500 px-3 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                        >
                            <CalendarClock className="h-3.5 w-3.5" />
                            {buyingNow ? 'Redirecting...' : isPreorderExpired ? 'Pre-Order Ended' : 'Pre-Order'}
                        </Button>
                    ) : (
                        <button
                            type="button"
                            disabled={!inStock || adding}
                            onClick={handleQuickAddToCart}
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45"
                            aria-label={`Add ${product.name} to cart`}
                        >
                            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
                        </button>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:shadow-md">
            <div className="relative p-2 pb-0 sm:p-2.5 sm:pb-0">
                <Link
                    href={`/products/${product.slug}`}
                    className="relative block aspect-square overflow-hidden rounded-lg bg-slate-100"
                >
                    <img
                        src={product.primary_image || '/images/product-placeholder.svg'}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    {(isPreorder || !inStock || discountPercent > 0) && (
                        <div className="absolute left-2 top-2 flex flex-col gap-1">
                            {isPreorder ? (
                                <span className="rounded-xs bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                    PRE-ORDER
                                </span>
                            ) : (
                                !inStock && (
                                    <span className="rounded-xs bg-zinc-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                        SOLD OUT
                                    </span>
                                )
                            )}
                            {discountPercent > 0 && (
                                <Badge variant="destructive" className="w-fit px-1.5 py-0.5 text-[10px]">
                                    -{discountPercent}%
                                </Badge>
                            )}
                        </div>
                    )}
                </Link>

                <div className="absolute right-4 top-4 z-10 flex flex-col gap-1.5 sm:right-5 sm:top-5">
                    <button
                        type="button"
                        onClick={handleQuickView}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-black/5 bg-white/95 text-zinc-700 shadow-sm transition-colors hover:bg-white sm:h-8 sm:w-8"
                        aria-label={`Quick view ${product.name}`}
                    >
                        <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleToggleWishlist}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-black/5 bg-white/95 text-zinc-700 shadow-sm transition-colors hover:bg-white sm:h-8 sm:w-8"
                        aria-label={`Add ${product.name} to wishlist`}
                    >
                        <Heart
                            className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                                wishlisted ? 'fill-red-500 text-red-500' : ''
                            }`}
                        />
                    </button>
                </div>

                {!isPreorder && (
                    <button
                        type="button"
                        disabled={!inStock || adding}
                        onClick={handleQuickAddToCart}
                        className="absolute -bottom-3 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-white shadow-md transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-45 sm:right-5 sm:h-10 sm:w-10"
                        aria-label={inStock ? `Add ${product.name} to cart` : `${product.name} out of stock`}
                    >
                        {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
                    </button>
                )}
            </div>

            <div className="flex flex-1 flex-col p-2 pt-2.5 sm:p-2.5 sm:pt-3">
                <div className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    {categoryLabel}
                </div>

                <Link
                    href={`/products/${product.slug}`}
                    className="mt-0.5 block truncate text-xs font-medium text-foreground hover:text-primary sm:text-sm"
                >
                    {product.name}
                </Link>

                <div className="mt-1">
                    <ProductPrice price={product.price} salePrice={product.sale_price} size="sm" />
                </div>

                <div className="mt-0.5 text-[11px] text-muted-foreground">
                    {isPreorder ? (
                        <span className={`font-medium ${isPreorderExpired ? 'text-red-600' : 'text-amber-600'}`}>
                            {isPreorderExpired ? 'Pre-Order Ended' : 'Available for Pre-Order'}
                        </span>
                    ) : hasOptions ? (
                        'Options available'
                    ) : inStock ? (
                        <span className="text-emerald-700">In stock</span>
                    ) : (
                        <span className="text-red-600">Out of stock</span>
                    )}
                </div>

                {isPreorder ? (
                    <Button
                        type="button"
                        size="sm"
                        disabled={isPreorderExpired || buyingNow}
                        loading={buyingNow}
                        onClick={handleBuyNow}
                        className="mt-2 h-8 w-full bg-amber-500 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                    >
                        <CalendarClock className="h-3.5 w-3.5" />
                        {buyingNow ? 'Redirecting...' : isPreorderExpired ? 'Pre-Order Ended' : 'Pre-Order'}
                    </Button>
                ) : (
                    <Button
                        type="button"
                        size="sm"
                        disabled={!inStock || adding || buyingNow}
                        loading={buyingNow}
                        onClick={handleBuyNow}
                        className={`mt-2 h-8 w-full text-xs font-semibold ${
                            inStock && !buyingNow ? 'animate-buy-now-jump' : ''
                        }`}
                    >
                        <Zap className="h-3.5 w-3.5" />
                        {buyingNow ? 'Redirecting...' : inStock ? 'Buy Now' : 'Out of Stock'}
                    </Button>
                )}
            </div>

            {hasOptions && (
                <FormModal
                    open={buyNowModalOpen}
                    onOpenChange={setBuyNowModalOpen}
                    title="Select Variant for Checkout"
                    maxWidthClass="max-w-md"
                >
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-2.5">
                            <img
                                src={product.primary_image || '/images/product-placeholder.svg'}
                                alt={product.name}
                                className="h-14 w-14 shrink-0 rounded-md object-cover"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                                <Link
                                    href={`/products/${product.slug}`}
                                    onClick={() => setBuyNowModalOpen(false)}
                                    className="block truncate text-sm font-semibold text-foreground hover:text-primary hover:underline"
                                >
                                    {product.name}
                                </Link>
                                <div className="flex items-center justify-between gap-2">
                                    <ProductPrice
                                        price={activeBuyNowVariant?.price ?? product.price}
                                        salePrice={activeBuyNowVariant ? activeBuyNowVariant.sale_price : product.sale_price}
                                        size="sm"
                                    />
                                    {activeBuyNowVariant && (
                                        <span className="text-xs text-muted-foreground">
                                            {activeBuyNowVariant.available_stock > 0
                                                ? `${activeBuyNowVariant.available_stock} in stock`
                                                : 'Out of stock'}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <VariantSelector
                            variants={variants}
                            selectedVariant={activeBuyNowVariant}
                            onSelectVariant={(variant) => setSelectedVariantId(variant.id)}
                        />

                        <div className="flex items-center justify-end gap-2 border-t pt-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setBuyNowModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                disabled={!activeBuyNowVariant || (isPreorder ? isPreorderExpired : activeBuyNowVariant.available_stock <= 0) || buyingNow}
                                loading={buyingNow}
                                className={
                                    isPreorder
                                        ? 'bg-amber-500 text-white hover:bg-amber-600'
                                        : activeBuyNowVariant && activeBuyNowVariant.available_stock > 0 && !buyingNow
                                          ? 'animate-buy-now-jump'
                                          : ''
                                }
                                onClick={async () => {
                                    await executeCartAction('buy_now', activeBuyNowVariant?.id ?? null);
                                    setBuyNowModalOpen(false);
                                }}
                            >
                                {isPreorder ? <CalendarClock /> : <Zap />}
                                {isPreorder ? 'Pre-Order Now' : 'Proceed to Checkout'}
                            </Button>
                        </div>
                    </div>
                </FormModal>
            )}
        </div>
    );
}
