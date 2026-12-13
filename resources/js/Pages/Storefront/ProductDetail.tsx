import React, { useEffect, useRef, useState } from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    ShoppingCart,
    Check,
    ArrowLeft,
    Zap,
    MessageCircle,
    Phone,
    MessageSquare,
    Play,
    Share2,
    Star,
    ShieldCheck,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ProductPrice } from '@/components/storefront/ProductPrice';
import { ProductRating } from '@/components/storefront/ProductRating';
import { ProductGrid } from '@/components/storefront/ProductGrid';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { useToast } from '@/components/shared/ToastProvider';
import type { PageProps, Product, ProductImage, ProductVariant } from '@/types';

function isVideoMedia(item: ProductImage): boolean {
    if (item.media_type === 'video') return true;
    const url = item.url.toLowerCase();
    return (
        url.includes('youtube.com/watch') ||
        url.includes('youtu.be/') ||
        url.includes('youtube.com/embed') ||
        url.includes('vimeo.com/') ||
        /\.(mp4|webm|ogg)(\?.*)?$/i.test(url)
    );
}

function getEmbedUrl(url: string): string | null {
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{6,})/);
    if (ytMatch) {
        return `https://www.youtube.com/embed/${ytMatch[1]}?rel=0`;
    }
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    return null;
}

interface ProductDetailProps {
    product: Product;
    relatedProducts: Product[];
}

export default function ProductDetail({ product, relatedProducts }: ProductDetailProps) {
    const { auth, app } = usePage<PageProps>().props;
    const { toast } = useToast();

    const galleryMedia: ProductImage[] =
        product.images && product.images.length > 0
            ? product.images
            : product.primary_image
              ? [{ id: 0, url: product.primary_image, media_type: 'image', alt_text: product.name, is_primary: true }]
              : [];
    const [activeMediaIndex, setActiveMediaIndex] = useState(0);
    const activeMedia = galleryMedia[activeMediaIndex] ?? galleryMedia[0] ?? null;

    const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(
        product.variants && product.variants.length > 0 ? product.variants[0] : null
    );
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [buyingNow, setBuyingNow] = useState(false);
    const [showStickyBar, setShowStickyBar] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [activeTab, setActiveTab] = useState<'description' | 'specifications' | 'reviews'>('description');
    const mainActionsRef = useRef<HTMLDivElement | null>(null);

    const reviewForm = useForm({
        rating: 5,
        title: '',
        comment: '',
    });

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
        setAdding(true);
        try {
            await addSelectedItemToCart();
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('voxcart:open-cart'));
            }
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

    const handleShare = async () => {
        if (typeof window === 'undefined') return;
        const shareUrl = window.location.href;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: product.name,
                    text: product.short_description ?? product.name,
                    url: shareUrl,
                });
                return;
            } catch {
                // fallback to clipboard copy
            }
        }
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopiedLink(true);
            toast('Link copied', 'Product link copied to clipboard.', 'success');
            setTimeout(() => setCopiedLink(false), 2000);
        } catch {
            toast('Share', shareUrl, 'info');
        }
    };

    const submitReview = (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth.user) {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('voxcart:open-auth', { detail: { mode: 'login' } }));
            }
            toast('Sign in required', 'Please sign in to submit your review.', 'info');
            return;
        }
        reviewForm.post(`/products/${product.id}/reviews`, {
            preserveScroll: true,
            onSuccess: () => {
                reviewForm.reset('title', 'comment');
                reviewForm.setData('rating', 5);
            },
        });
    };

    const supportPhone = app.supportPhone || '+8801700000000';
    const supportWhatsapp = (app.supportWhatsapp || '8801700000000').replace(/[^0-9]/g, '');
    const supportMessenger = app.supportMessenger || 'voxcart.ai';
    const productInquiryText = encodeURIComponent(
        `Hello, I want to know more about ${product.name} (SKU: ${selectedVariant?.sku ?? product.sku}).`
    );

    const specEntries = product.specifications ? Object.entries(product.specifications) : [];
    const reviews = product.reviews ?? [];

    return (
        <AppLayout title={product.name}>
            <div className="mx-auto max-w-7xl px-3 pb-24 pt-2.5 sm:px-6 sm:py-6 lg:px-8">
                <Breadcrumb
                    className="mb-2.5 sm:mb-4"
                    items={[
                        { label: 'Shop', href: '/products' },
                        ...(product.category
                            ? [
                                  {
                                      label: product.category.name,
                                      href: `/products?category=${product.category.slug}`,
                                      uppercase: true,
                                  },
                              ]
                            : []),
                        { label: product.name },
                    ]}
                />

                {/* Balanced 2-Column Hero (No vertical whitespace gap) */}
                <div className="grid gap-4 lg:grid-cols-12 lg:items-start lg:gap-8">
                    <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:gap-3 lg:col-span-6">
                        {galleryMedia.length > 1 && (
                            <div className="flex flex-row gap-2 overflow-x-auto pb-1 sm:max-h-[380px] sm:w-18 sm:shrink-0 sm:flex-col sm:overflow-y-auto sm:pb-0 sm:pr-0.5">
                                {galleryMedia.map((media, idx) => {
                                    const isActive = idx === activeMediaIndex;
                                    const isVid = isVideoMedia(media);
                                    return (
                                        <button
                                            key={media.id ?? idx}
                                            type="button"
                                            onClick={() => setActiveMediaIndex(idx)}
                                            className={`relative aspect-square h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border transition-all sm:h-auto sm:w-full ${
                                                isVid ? 'bg-slate-900 text-white' : 'bg-slate-50'
                                            } ${
                                                isActive
                                                    ? 'border-primary ring-2 ring-primary/25'
                                                    : 'border-border opacity-80 hover:opacity-100'
                                            }`}
                                        >
                                            {isVid ? (
                                                <div className="flex h-full w-full flex-col items-center justify-center gap-0.5">
                                                    <Play className="h-4 w-4 fill-white text-white" />
                                                    <span className="text-[9px] font-semibold uppercase tracking-wider">Video</span>
                                                </div>
                                            ) : (
                                                <img
                                                    src={media.url}
                                                    alt={media.alt_text ?? product.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        <div className="relative flex h-56 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-slate-50 sm:h-[380px] sm:flex-1">
                            {activeMedia ? (
                                isVideoMedia(activeMedia) ? (
                                    getEmbedUrl(activeMedia.url) ? (
                                        <iframe
                                            src={getEmbedUrl(activeMedia.url) ?? undefined}
                                            title={activeMedia.alt_text ?? `${product.name} video`}
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                            className="h-full w-full border-0"
                                        />
                                    ) : (
                                        <video
                                            src={activeMedia.url}
                                            controls
                                            playsInline
                                            className="h-full w-full bg-black object-contain"
                                        />
                                    )
                                ) : (
                                    <img
                                        src={activeMedia.url}
                                        alt={activeMedia.alt_text ?? product.name}
                                        className="h-full w-full object-contain"
                                    />
                                )
                            ) : (
                                <img
                                    src="/images/product-placeholder.svg"
                                    alt={product.name}
                                    className="h-full w-full object-contain"
                                />
                            )}
                        </div>
                    </div>

                    <div className="space-y-2.5 sm:space-y-3.5 lg:col-span-6">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {product.category?.name && (
                                <span className="font-medium text-foreground">{product.category.name}</span>
                            )}
                            {product.category?.name && product.brand?.name && <span>·</span>}
                            {product.brand?.name && <span>{product.brand.name}</span>}
                            {(product.category?.name || product.brand?.name) && <span>·</span>}
                            <ProductRating rating={product.rating_avg} reviewsCount={product.reviews_count} />
                        </div>

                        <h1 className="text-lg font-bold leading-snug text-foreground sm:text-3xl">{product.name}</h1>

                        <ProductPrice price={activePrice} salePrice={activeSalePrice} size="lg" />

                        {product.short_description && (
                            <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">{product.short_description}</p>
                        )}

                        {product.variants && product.variants.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                <span className="text-xs font-medium text-foreground sm:text-sm">Variant:</span>
                                {product.variants.map((variant) => (
                                    <button
                                        key={variant.id}
                                        type="button"
                                        onClick={() => setSelectedVariant(variant)}
                                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors sm:px-3 sm:py-1.5 ${
                                            selectedVariant?.id === variant.id
                                                ? 'border-primary bg-primary/5 text-primary'
                                                : 'border-border bg-card text-foreground hover:bg-muted'
                                        }`}
                                    >
                                        {variant.name}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div ref={mainActionsRef} className="space-y-2 pt-0.5 sm:space-y-2.5">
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

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <Check className="h-4 w-4 text-emerald-600" />
                                {activeStock > 0 ? `${activeStock} units available` : 'Currently out of stock'} · SKU:{' '}
                                <span className="font-mono">{selectedVariant?.sku ?? product.sku}</span>
                            </span>
                            <button
                                type="button"
                                onClick={handleShare}
                                className="inline-flex cursor-pointer items-center gap-1 font-medium text-primary hover:underline"
                            >
                                <Share2 className="h-3.5 w-3.5" />
                                {copiedLink ? 'Link Copied' : 'Share Product'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Full-Width Description, Specifications & Rating/Reviews Tabs */}
                <section className="mt-6 rounded-2xl border border-border bg-card shadow-2xs sm:mt-8">
                    <div className="flex border-b border-border px-4 sm:px-6">
                        {[
                            { id: 'description' as const, label: 'Description' },
                            { id: 'specifications' as const, label: 'Specifications' },
                            { id: 'reviews' as const, label: `Rating & Reviews (${product.reviews_count})` },
                        ].map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`cursor-pointer border-b-2 px-3 py-3.5 text-xs font-semibold transition-colors sm:px-5 sm:text-sm ${
                                        isActive
                                            ? 'border-primary text-primary'
                                            : 'border-transparent text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="p-4 sm:p-6">
                        {activeTab === 'description' && (
                            <div className="space-y-3 text-sm leading-relaxed text-slate-700">
                                {product.description ? (
                                    <p className="whitespace-pre-line">{product.description}</p>
                                ) : product.short_description ? (
                                    <p>{product.short_description}</p>
                                ) : (
                                    <p className="text-muted-foreground">No detailed description available for this product.</p>
                                )}
                            </div>
                        )}

                        {activeTab === 'specifications' && (
                            <div>
                                {specEntries.length > 0 ? (
                                    <dl className="divide-y divide-border rounded-xl border border-border text-sm">
                                        {specEntries.map(([key, value], idx) => (
                                            <div
                                                key={key}
                                                className={`grid grid-cols-3 gap-4 px-4 py-2.5 ${
                                                    idx % 2 === 0 ? 'bg-slate-50/60' : 'bg-white'
                                                }`}
                                            >
                                                <dt className="font-medium text-muted-foreground">{key}</dt>
                                                <dd className="col-span-2 font-medium text-foreground">{value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                ) : (
                                    <p className="text-sm text-muted-foreground">No technical specifications listed.</p>
                                )}
                            </div>
                        )}

                        {activeTab === 'reviews' && (
                            <div className="grid gap-6 lg:grid-cols-12">
                                <div className="space-y-4 lg:col-span-7">
                                    <div className="flex items-center gap-4 rounded-xl border border-border bg-slate-50/70 p-4">
                                        <div className="text-center">
                                            <div className="font-mono text-3xl font-bold text-foreground">
                                                {Number(product.rating_avg || 0).toFixed(1)}
                                            </div>
                                            <div className="mt-1 flex items-center justify-center gap-0.5 text-amber-500">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <Star
                                                        key={star}
                                                        className={`h-3.5 w-3.5 ${
                                                            star <= Math.round(product.rating_avg)
                                                                ? 'fill-amber-400 text-amber-400'
                                                                : 'text-slate-300'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <div className="border-l border-border pl-4 text-xs text-muted-foreground sm:text-sm">
                                            <p className="font-semibold text-foreground">Customer Rating</p>
                                            <p>Based on {product.reviews_count} verified &amp; customer review(s)</p>
                                        </div>
                                    </div>

                                    {reviews.length === 0 ? (
                                        <p className="py-4 text-sm text-muted-foreground">
                                            No written reviews yet. Be the first to review this product!
                                        </p>
                                    ) : (
                                        <div className="space-y-3">
                                            {reviews.map((rev) => (
                                                <div key={rev.id} className="rounded-xl border border-border p-4 text-sm">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold text-foreground">{rev.author_name}</span>
                                                            {rev.is_verified_purchase && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                                                                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Buyer
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="text-xs text-muted-foreground">{rev.created_at}</span>
                                                    </div>
                                                    <div className="mt-1 flex items-center gap-0.5">
                                                        {[1, 2, 3, 4, 5].map((star) => (
                                                            <Star
                                                                key={star}
                                                                className={`h-3.5 w-3.5 ${
                                                                    star <= rev.rating
                                                                        ? 'fill-amber-400 text-amber-400'
                                                                        : 'text-slate-300'
                                                                }`}
                                                            />
                                                        ))}
                                                    </div>
                                                    {rev.title && (
                                                        <p className="mt-1.5 font-semibold text-foreground">{rev.title}</p>
                                                    )}
                                                    <p className="mt-1 text-slate-700">{rev.comment}</p>
                                                    {rev.admin_reply && (
                                                        <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-slate-700">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="font-semibold text-primary">
                                                                    {app.name} Reply
                                                                </span>
                                                                {rev.replied_at && (
                                                                    <span className="text-[11px] text-muted-foreground">
                                                                        {rev.replied_at}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="mt-1 text-slate-700">{rev.admin_reply}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="lg:col-span-5">
                                    <div className="rounded-xl border border-border bg-slate-50/50 p-4 sm:p-5">
                                        <h3 className="text-sm font-bold text-foreground">Write a Review</h3>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                                            Reviews are published after admin approval.
                                        </p>
                                        <form onSubmit={submitReview} className="mt-3 space-y-3">
                                            <div className="space-y-1">
                                                <Label required>Your Rating</Label>
                                                <div className="flex items-center gap-1.5">
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                        <button
                                                            key={star}
                                                            type="button"
                                                            onClick={() => reviewForm.setData('rating', star)}
                                                            className="cursor-pointer p-0.5"
                                                            aria-label={`Rate ${star} stars`}
                                                        >
                                                            <Star
                                                                className={`h-5 w-5 transition-colors ${
                                                                    star <= reviewForm.data.rating
                                                                        ? 'fill-amber-400 text-amber-400'
                                                                        : 'text-slate-300 hover:text-amber-300'
                                                                }`}
                                                            />
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-1">
                                                <Label htmlFor="review_title">Title (Optional)</Label>
                                                <Input
                                                    id="review_title"
                                                    value={reviewForm.data.title}
                                                    onChange={(e) => reviewForm.setData('title', e.target.value)}
                                                    placeholder="Summary of your experience"
                                                    error={reviewForm.errors.title}
                                                />
                                            </div>

                                            <div className="space-y-1">
                                                <Label htmlFor="review_comment" required>
                                                    Review
                                                </Label>
                                                <Textarea
                                                    id="review_comment"
                                                    rows={3}
                                                    value={reviewForm.data.comment}
                                                    onChange={(e) => reviewForm.setData('comment', e.target.value)}
                                                    placeholder="Share what you liked or disliked..."
                                                    error={reviewForm.errors.comment}
                                                    required
                                                />
                                            </div>

                                            <Button type="submit" className="w-full" loading={reviewForm.processing}>
                                                {reviewForm.processing ? 'Submitting...' : 'Submit Review'}
                                            </Button>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {relatedProducts.length > 0 && (
                    <section className="mt-8 sm:mt-10">
                        <h2 className="mb-4 text-lg font-bold text-foreground sm:text-xl">Related Products</h2>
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
