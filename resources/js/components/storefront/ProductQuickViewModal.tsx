import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    CalendarClock,
    X,
    ShoppingCart,
    Zap,
    ArrowRight,
    Eye,
    PackageCheck,
    MessageCircle,
    MessageSquare,
    Phone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductPrice } from '@/components/storefront/ProductPrice';
import { ProductRating } from '@/components/storefront/ProductRating';
import { VariantSelector } from '@/components/storefront/VariantSelector';
import { useToast } from '@/components/shared/ToastProvider';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
import type { PageProps, Product, ProductVariant } from '@/types';

export function ProductQuickViewModal() {
    const { app } = usePage<PageProps>().props;
    const { toast } = useToast();
    const [product, setProduct] = useState<Product | null>(null);
    const [visible, setVisible] = useState(false);
    const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
    const [activeImage, setActiveImage] = useState<string | null>(null);
    const [galleryPaused, setGalleryPaused] = useState(false);
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [buyingNow, setBuyingNow] = useState(false);
    useLockBodyScroll(Boolean(product));

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onQuickView = (event: Event) => {
            const custom = event as CustomEvent<{ product?: Product }>;
            const next = custom.detail?.product ?? null;
            if (!next) return;
            setProduct(next);
            setSelectedVariant(
                next.variants && next.variants.length > 0
                    ? (next.variants.find((v) => v.available_stock > 0) ?? next.variants[0])
                    : null
            );
            setActiveImage(next.primary_image ?? next.images?.[0]?.url ?? null);
            setQuantity(1);
            axios
                .post(`/products/${next.slug}/view`)
                .then((res) => {
                    const updatedViews = res.data?.views_count;
                    if (typeof updatedViews === 'number') {
                        setProduct((prev) =>
                            prev && prev.id === next.id ? { ...prev, views_count: updatedViews } : prev
                        );
                    }
                })
                .catch(() => {});
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => setVisible(true));
            });
        };
        window.addEventListener('voxcart:quick-view', onQuickView);
        return () => window.removeEventListener('voxcart:quick-view', onQuickView);
    }, []);

    const close = () => {
        setVisible(false);
        setTimeout(() => setProduct(null), 300);
    };

    useEffect(() => {
        if (!product || typeof window === 'undefined') return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [product]);

    const galleryImages =
        product?.images && product.images.length > 0
            ? product.images.filter((img) => img.media_type !== 'video')
            : product?.primary_image
              ? [{ id: 0, url: product.primary_image, alt_text: product.name, is_primary: true }]
              : [];

    useEffect(() => {
        if (!visible || !product || galleryImages.length <= 1 || galleryPaused) return;

        const timer = window.setInterval(() => {
            setActiveImage((prev) => {
                const urls = galleryImages.map((img) => img.url);
                if (urls.length <= 1) return prev;
                const currentIdx = prev ? urls.indexOf(prev) : 0;
                const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % urls.length;
                return urls[nextIdx];
            });
        }, 3500);

        return () => window.clearInterval(timer);
    }, [visible, product, galleryImages.length, galleryPaused]);

    if (!product) return null;
    const activePrice = selectedVariant ? selectedVariant.price : product.price;
    const activeSalePrice = selectedVariant ? selectedVariant.sale_price : product.sale_price;
    const activeStock = selectedVariant ? selectedVariant.available_stock : product.available_stock;

    const supportPhone = app?.supportPhone || '+8801700000000';
    const supportWhatsapp = (app?.supportWhatsapp || '8801700000000').replace(/\D+/g, '');
    const supportMessenger = app?.supportMessenger || 'voxcart.ai';
    const productInquiryText = encodeURIComponent(`Hi, I want to know more about: ${product.name}`);

    const addSelectedToCart = async () => {
        const res = await axios.post('/cart-api/items', {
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
        if (activeStock <= 0 || adding || buyingNow) return;
        setAdding(true);
        try {
            await addSelectedToCart();
            close();
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('voxcart:open-cart'));
            }
            toast('Added to cart', `${product.name} (${quantity}) added to your cart.`, 'success');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not add item.'
                : 'Could not add item.';
            toast('Cart error', msg, 'error');
        } finally {
            setAdding(false);
        }
    };

    const handleBuyNow = async () => {
        if (activeStock <= 0 || adding || buyingNow) return;
        setBuyingNow(true);
        try {
            await addSelectedToCart();
            close();
            router.visit('/checkout');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not proceed to checkout.'
                : 'Could not proceed to checkout.';
            toast('Checkout error', msg, 'error');
        } finally {
            setBuyingNow(false);
        }
    };

    return (
        <div
            className={`fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-3 backdrop-blur-2xs transition-opacity duration-300 ease-out sm:p-6 print:hidden ${
                visible ? 'opacity-100' : 'pointer-events-none opacity-0'
            }`}
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={`Quick view ${product.name}`}
        >
            <div
                className={`relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-2xl transition-all duration-300 ease-out ${
                    visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={close}
                    aria-label="Close quick view"
                    className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground shadow-xs transition-colors hover:bg-muted hover:text-foreground"
                >
                    <X className="h-4 w-4" />
                </button>

                <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                    <div className="grid gap-5 sm:grid-cols-12">
                    <div
                        className="flex flex-col gap-2.5 sm:col-span-5"
                        onMouseEnter={() => setGalleryPaused(true)}
                        onMouseLeave={() => setGalleryPaused(false)}
                    >
                        <div className="h-64 w-full overflow-hidden rounded-xl border border-border bg-slate-100 sm:h-[300px]">
                            <img
                                src={activeImage || '/images/product-placeholder.svg'}
                                alt={product.name}
                                className="h-full w-full object-cover"
                            />
                        </div>

                        {galleryImages.length > 1 && (
                            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                                {galleryImages.map((img) => (
                                    <button
                                        key={img.id}
                                        type="button"
                                        onClick={() => setActiveImage(img.url)}
                                        className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border bg-card transition-all ${
                                            activeImage === img.url
                                                ? 'border-primary ring-2 ring-primary/25'
                                                : 'border-border opacity-80 hover:border-foreground/40 hover:opacity-100'
                                        }`}
                                    >
                                        <img
                                            src={img.url}
                                            alt={img.alt_text ?? product.name}
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col space-y-3 sm:col-span-7">
                        <div className="flex flex-wrap items-center gap-2 pr-8 text-xs text-muted-foreground">
                            {product.category?.name && (
                                <span className="font-medium uppercase tracking-wider">{product.category.name}</span>
                            )}
                            {product.category?.name && product.brand?.name && <span>·</span>}
                            {product.brand?.name && <span>{product.brand.name}</span>}
                            <ProductRating rating={product.rating_avg} reviewsCount={product.reviews_count} />
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                                <Eye className="h-3.5 w-3.5" />
                                {(product.views_count ?? 0).toLocaleString()} views
                            </span>
                        </div>

                        <Link
                            href={`/products/${product.slug}`}
                            onClick={(e) => {
                                e.preventDefault();
                                close();
                                router.visit(`/products/${product.slug}`);
                            }}
                            className="text-lg font-bold leading-snug text-foreground hover:text-primary hover:underline sm:text-xl"
                        >
                            {product.name}
                        </Link>

                        <div className="flex items-center justify-between gap-3">
                            <ProductPrice price={activePrice} salePrice={activeSalePrice} size="lg" />
                            <span className="flex items-center gap-1 text-xs font-medium">
                                {product.is_preorder ? (
                                    <span className="flex items-center gap-1 text-amber-600">
                                        <CalendarClock className="h-3.5 w-3.5" /> Pre-Order
                                    </span>
                                ) : activeStock > 0 ? (
                                    <span className="flex items-center gap-1 text-emerald-700">
                                        <PackageCheck className="h-3.5 w-3.5" /> In stock ({activeStock})
                                    </span>
                                ) : (
                                    <span className="text-red-600">Out of stock</span>
                                )}
                            </span>
                        </div>

                        {product.short_description && (
                            <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                {product.short_description}
                            </p>
                        )}

                        {product.variants && product.variants.length > 0 && (
                            <VariantSelector
                                variants={product.variants}
                                selectedVariant={selectedVariant}
                                onSelectVariant={(variant) => {
                                    setSelectedVariant(variant);
                                    setQuantity(1);
                                }}
                            />
                        )}

                        <div className="mt-auto space-y-2.5 pt-2">
                            <div className="grid grid-cols-3 gap-2">
                                <a
                                    href={`https://m.me/${supportMessenger}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#0084FF] px-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0073E6]"
                                >
                                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span>Messenger</span>
                                </a>
                                <a
                                    href={`https://wa.me/${supportWhatsapp}?text=${productInquiryText}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#25D366] px-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1EBE5D]"
                                >
                                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                                    <span>WhatsApp</span>
                                </a>
                                <a
                                    href={`tel:${supportPhone}`}
                                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-slate-900"
                                >
                                    <Phone className="h-3.5 w-3.5 shrink-0" />
                                    <span>Contact</span>
                                </a>
                            </div>

                            <Link
                                href={`/products/${product.slug}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    close();
                                    router.visit(`/products/${product.slug}`);
                                }}
                                className="flex items-center justify-center gap-1 pt-1 text-xs font-medium text-primary hover:underline"
                            >
                                View Full Details
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                    </div>
                    </div>
                </div>

                {/* Always-Visible Sticky Action Footer (No Scrolling Required) */}
                <div className="shrink-0 border-t border-border bg-card px-4 py-3 sm:px-6">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex shrink-0 items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                aria-label="Decrease quantity"
                                className="flex h-10 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold hover:bg-muted"
                            >
                                -
                            </button>
                            <span className="flex h-10 min-w-10 items-center justify-center rounded-lg border border-border bg-slate-50 px-2 font-mono text-sm font-bold">
                                {quantity}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    setQuantity((q) =>
                                        Math.min(Math.max(1, product.is_preorder ? 20 : activeStock), q + 1)
                                    )
                                }
                                aria-label="Increase quantity"
                                className="flex h-10 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold hover:bg-muted"
                            >
                                +
                            </button>
                        </div>

                        {!product.is_preorder && (
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10 flex-1"
                                disabled={activeStock <= 0 || adding || buyingNow}
                                loading={adding}
                                onClick={handleAddToCart}
                            >
                                <ShoppingCart className="h-4 w-4" />
                                {adding ? 'Adding...' : activeStock > 0 ? 'Add to Cart' : 'Out of Stock'}
                            </Button>
                        )}

                        {product.is_preorder ? (
                            (() => {
                                const isPreorderExpired = Boolean(
                                    product.preorder_release_date &&
                                        product.preorder_release_date < new Date().toISOString().slice(0, 10)
                                );
                                return (
                                    <Button
                                        type="button"
                                        className="h-10 flex-1 bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50"
                                        disabled={isPreorderExpired || buyingNow}
                                        loading={buyingNow}
                                        onClick={handleBuyNow}
                                    >
                                        <CalendarClock className="h-4 w-4" />
                                        {buyingNow
                                            ? 'Redirecting...'
                                            : isPreorderExpired
                                              ? 'Pre-Order Ended'
                                              : 'Pre-Order'}
                                    </Button>
                                );
                            })()
                        ) : (
                            <Button
                                type="button"
                                className={`h-10 flex-1 ${activeStock > 0 && !buyingNow ? 'animate-buy-now-jump' : ''}`}
                                disabled={activeStock <= 0 || adding || buyingNow}
                                loading={buyingNow}
                                onClick={handleBuyNow}
                            >
                                <Zap className="h-4 w-4" />
                                {buyingNow ? 'Redirecting...' : 'Buy Now'}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
