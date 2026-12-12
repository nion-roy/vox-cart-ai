import React, { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import { ShoppingCart, Check, ArrowLeft, Zap, MessageCircle, Phone, MessageSquare } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ProductPrice } from '@/components/storefront/ProductPrice';
import { ProductRating } from '@/components/storefront/ProductRating';
import { ProductGrid } from '@/components/storefront/ProductGrid';
import { useToast } from '@/components/shared/ToastProvider';
import type { PageProps, Product, ProductVariant } from '@/types';

interface ProductDetailProps {
    product: Product;
    relatedProducts: Product[];
}

export default function ProductDetail({ product, relatedProducts }: ProductDetailProps) {
    const { app } = usePage<PageProps>().props;
    const { toast } = useToast();
    const galleryImages =
        product.images && product.images.length > 0
            ? product.images
            : product.primary_image
              ? [{ id: 0, url: product.primary_image, alt_text: product.name, is_primary: true }]
              : [];
    const [activeImageUrl, setActiveImageUrl] = useState<string | null>(
        galleryImages[0]?.url ?? product.primary_image ?? null
    );
    const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
        product.variants && product.variants.length > 0 ? product.variants[0] : null
    );
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [buyingNow, setBuyingNow] = useState(false);
    const [showStickyBar, setShowStickyBar] = useState(false);
    const mainActionsRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const target = mainActionsRef.current;
        if (!target || typeof IntersectionObserver === 'undefined') return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                const isOffScreen = !entry.isIntersecting;
                setShowStickyBar(isOffScreen);
                window.dispatchEvent(new CustomEvent('voxcart:sticky-bar', { detail: { visible: isOffScreen } }));
            },
            { threshold: 0.1 }
        );

        observer.observe(target);
        return () => {
            observer.disconnect();
            window.dispatchEvent(new CustomEvent('voxcart:sticky-bar', { detail: { visible: false } }));
        };
    }, []);

    const activePrice = selectedVariant ? selectedVariant.price : product.price;
    const activeSalePrice = selectedVariant ? selectedVariant.sale_price : product.sale_price;
    const activeStock = selectedVariant ? selectedVariant.available_stock : product.available_stock;

    const addSelectedItemToCart = async () => {
        const res = await axios.post('/api/v1/cart/items', {
            product_id: product.id,
            product_variant_id: selectedVariant?.id ?? null,
            quantity,
        });
        const updatedCart = res.data?.data ?? res.data;
        if (typeof window !== 'undefined') {
            window.dispatchEvent(
                new CustomEvent('voxcart:cart-updated', {
                    detail:
                        typeof updatedCart?.items_count === 'number'
                            ? { items_count: updatedCart.items_count }
                            : { delta: quantity },
                })
            );
        }
    };

    const handleAddToCart = async () => {
        setAdding(true);
        try {
            await addSelectedItemToCart();
            toast('Added to cart', `${product.name} (${quantity}) added to your cart.`, 'success');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message ?? 'Could not add item.' : 'Could not add item.';
            toast('Cart error', msg, 'error');
        } finally {
            setAdding(false);
        }
    };

    const handleBuyNow = async () => {
        setBuyingNow(true);
        try {
            await addSelectedItemToCart();
            router.visit('/checkout');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message ?? 'Could not proceed to checkout.' : 'Could not proceed to checkout.';
            toast('Checkout error', msg, 'error');
            setBuyingNow(false);
        }
    };

    const supportPhone = app.supportPhone || '+8801700000000';
    const supportWhatsapp = (app.supportWhatsapp || '8801700000000').replace(/[^0-9]/g, '');
    const supportMessenger = app.supportMessenger || 'voxcart.ai';
    const productInquiryText = encodeURIComponent(
        `Hello, I want to know more about ${product.name} (SKU: ${selectedVariant?.sku ?? product.sku}).`
    );

    return (
        <AppLayout title={product.name}>
            <div className="mx-auto max-w-7xl px-3.5 pb-24 pt-2.5 sm:px-6 sm:py-8 lg:px-8">
                <Link href="/products" className="mb-2.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground sm:mb-6 sm:text-sm">
                    <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" /> Back to catalog
                </Link>

                <div className="grid gap-3 lg:grid-cols-2 lg:gap-10">
                    <div className="flex gap-2.5 sm:gap-3">
                        {galleryImages.length > 0 && (
                            <div className="flex max-h-52 w-14 shrink-0 flex-col gap-1.5 overflow-y-auto pr-0.5 sm:max-h-[380px] sm:w-20 sm:gap-2">
                                {galleryImages.map((img) => {
                                    const isActive = (activeImageUrl ?? galleryImages[0]?.url) === img.url;
                                    return (
                                        <button
                                            key={img.id}
                                            type="button"
                                            onClick={() => setActiveImageUrl(img.url)}
                                            className={`aspect-square w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-white p-0.5 transition-colors ${
                                                isActive
                                                    ? 'border-primary ring-1 ring-primary'
                                                    : 'border-border opacity-75 hover:opacity-100'
                                            }`}
                                        >
                                            <img
                                                src={img.url}
                                                alt={img.alt_text ?? product.name}
                                                className="h-full w-full rounded-lg object-contain"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        <div className="flex h-52 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-border bg-white p-2 sm:h-[380px] sm:p-4">
                            {activeImageUrl ? (
                                <img
                                    src={activeImageUrl}
                                    alt={product.name}
                                    className="max-h-full max-w-full object-contain"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                    No image
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2.5 sm:space-y-5">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            {product.category && <Badge variant="secondary">{product.category.name}</Badge>}
                            {product.brand && <Badge variant="outline">{product.brand.name}</Badge>}
                            <ProductRating rating={product.rating_avg} reviewsCount={product.reviews_count} />
                        </div>

                        <h1 className="text-lg font-bold leading-snug text-foreground sm:text-3xl">{product.name}</h1>

                        <ProductPrice price={activePrice} salePrice={activeSalePrice} size="lg" />

                        {product.short_description && (
                            <p className="line-clamp-1 text-xs text-muted-foreground sm:line-clamp-none sm:text-sm">{product.short_description}</p>
                        )}

                        {product.variants && product.variants.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 sm:block sm:space-y-2">
                                <p className="text-xs font-medium text-foreground sm:text-sm">Variant:</p>
                                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                    {product.variants.map((variant) => (
                                        <button
                                            key={variant.id}
                                            type="button"
                                            onClick={() => setSelectedVariant(variant)}
                                            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:py-2 ${
                                                selectedVariant?.id === variant.id
                                                    ? 'border-primary bg-primary/5 text-primary'
                                                    : 'border-border bg-card text-foreground hover:bg-muted'
                                            }`}
                                        >
                                            {variant.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div ref={mainActionsRef} className="space-y-2 pt-0.5 sm:space-y-3 sm:pt-1">
                            <div className="flex items-center gap-2">
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                        aria-label="Decrease quantity"
                                        className="flex h-10 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-base font-semibold text-foreground transition-colors hover:bg-muted active:scale-95 sm:h-11 sm:w-10"
                                    >
                                        -
                                    </button>
                                    <span className="flex h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-slate-50 px-2 font-mono text-sm font-bold text-foreground sm:h-11 sm:min-w-11">
                                        {quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setQuantity((q) => Math.min(Math.max(1, activeStock), q + 1))}
                                        aria-label="Increase quantity"
                                        className="flex h-10 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-base font-semibold text-foreground transition-colors hover:bg-muted active:scale-95 sm:h-11 sm:w-10"
                                    >
                                        +
                                    </button>
                                </div>

                                <Button
                                    type="button"
                                    size="lg"
                                    variant="outline"
                                    className="h-10 flex-1 sm:h-11"
                                    disabled={activeStock <= 0 || adding || buyingNow}
                                    loading={adding}
                                    onClick={handleAddToCart}
                                >
                                    <ShoppingCart className="h-4 w-4" />
                                    {adding ? 'Adding...' : activeStock > 0 ? 'Add to Cart' : 'Out of Stock'}
                                </Button>
                            </div>

                            <Button
                                type="button"
                                size="lg"
                                className={`h-10 w-full sm:h-11 ${activeStock > 0 && !buyingNow ? 'animate-buy-now-jump' : ''}`}
                                disabled={activeStock <= 0 || adding || buyingNow}
                                loading={buyingNow}
                                onClick={handleBuyNow}
                            >
                                <Zap className="h-4 w-4" />
                                {buyingNow ? 'Redirecting...' : 'Buy Now'}
                            </Button>

                            <div className="grid grid-cols-3 gap-2">
                                <a
                                    href={`https://m.me/${supportMessenger}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#0084FF] px-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0073E6] sm:h-11 sm:px-3"
                                >
                                    <MessageCircle className="h-4 w-4 shrink-0" />
                                    <span>Messenger</span>
                                </a>
                                <a
                                    href={`https://wa.me/${supportWhatsapp}?text=${productInquiryText}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1EBE5D] sm:h-11 sm:px-3"
                                >
                                    <MessageSquare className="h-4 w-4 shrink-0" />
                                    <span>WhatsApp</span>
                                </a>
                                <a
                                    href={`tel:${supportPhone}`}
                                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-900 sm:h-11 sm:px-3"
                                >
                                    <Phone className="h-4 w-4 shrink-0" />
                                    <span>Contact</span>
                                </a>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Check className="h-4 w-4 text-emerald-600" />
                            <span>
                                {activeStock > 0 ? `${activeStock} units available` : 'Currently out of stock'} · SKU:{' '}
                                {selectedVariant?.sku ?? product.sku}
                            </span>
                        </div>

                        {product.specifications && Object.keys(product.specifications).length > 0 && (
                            <div className="rounded-2xl border border-border bg-card p-5">
                                <h2 className="mb-3 text-sm font-semibold text-foreground">Specifications</h2>
                                <dl className="grid grid-cols-2 gap-2 text-xs">
                                    {Object.entries(product.specifications).map(([key, value]) => (
                                        <React.Fragment key={key}>
                                            <dt className="font-medium text-muted-foreground">{key}</dt>
                                            <dd className="text-foreground">{value}</dd>
                                        </React.Fragment>
                                    ))}
                                </dl>
                            </div>
                        )}
                    </div>
                </div>

                {relatedProducts.length > 0 && (
                    <section className="mt-14">
                        <h2 className="mb-6 text-xl font-bold text-foreground">Related Products</h2>
                        <ProductGrid products={relatedProducts} />
                    </section>
                )}
            </div>

            {/* Mobile Sticky Buy Now Bar (only visible when main Buy Now is scrolled out of view) */}
            {showStickyBar && (
                <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-card px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] md:hidden print:hidden">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        {product.primary_image ? (
                            <img
                                src={product.primary_image}
                                alt={product.name}
                                className="h-11 w-11 shrink-0 rounded-lg border border-border object-cover"
                            />
                        ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] text-muted-foreground">
                                No img
                            </div>
                        )}
                        <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">{product.name}</p>
                            <ProductPrice price={activePrice} salePrice={activeSalePrice} size="sm" />
                        </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                        <Button
                            type="button"
                            size="sm"
                            disabled={activeStock <= 0 || adding || buyingNow}
                            loading={buyingNow}
                            onClick={handleBuyNow}
                            className={`h-10 px-4 ${activeStock > 0 && !buyingNow ? 'animate-buy-now-jump' : ''}`}
                        >
                            <Zap className="h-4 w-4" />
                            {buyingNow ? 'Wait...' : activeStock > 0 ? 'Buy Now' : 'Out'}
                        </Button>
                    </div>
                </div>
            </div>
            )}
        </AppLayout>
    );
}
