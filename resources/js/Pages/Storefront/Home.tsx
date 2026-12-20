import React, { useEffect, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    Mic,
    ArrowRight,
    Sparkles,
    ShieldCheck,
    Truck,
    ChevronLeft,
    ChevronRight,
    Zap,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { ProductGrid } from '@/components/storefront/ProductGrid';
import type { CategorySummary, Product } from '@/types';

interface HeroSlideConfig {
    badge: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    secondaryVoice: boolean;
    gradient: string;
    productSource?: string;
}

interface PromoCardConfig {
    mode?: 'text' | 'image' | 'video';
    mediaUrl?: string;
    badge: string;
    title: string;
    subtitle?: string;
    href?: string;
    highlights?: string[];
}

interface HeroConfig {
    slides: HeroSlideConfig[];
    promo_cards: {
        voice: PromoCardConfig;
        deals: PromoCardConfig;
    };
}

interface HomeProps {
    featuredCategories: CategorySummary[];
    featuredProducts: Product[];
    trendingProducts: Product[];
    newArrivals: Product[];
    heroConfig: HeroConfig;
}

export default function Home({
    featuredCategories,
    featuredProducts,
    trendingProducts,
    newArrivals,
    heroConfig,
}: HomeProps) {
    const [activeSlide, setActiveSlide] = useState(0);
    const [activeCategorySlide, setActiveCategorySlide] = useState(0);
    const [categoryOverflow, setCategoryOverflow] = useState(false);
    const categorySliderRef = useRef<HTMLDivElement | null>(null);

    const scrollCategories = (direction: 'prev' | 'next') => {
        const el = categorySliderRef.current;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 4) return;
        const step = Math.max(115, el.clientWidth * 0.65);

        if (direction === 'next') {
            if (el.scrollLeft >= maxScroll - 4) {
                el.scrollTo({ left: 0, behavior: 'smooth' });
            } else {
                el.scrollBy({ left: step, behavior: 'smooth' });
            }
        } else {
            if (el.scrollLeft <= 4) {
                el.scrollTo({ left: maxScroll, behavior: 'smooth' });
            } else {
                el.scrollBy({ left: -step, behavior: 'smooth' });
            }
        }
    };

    const handleCategoryScroll = () => {
        const el = categorySliderRef.current;
        if (!el || featuredCategories.length === 0) return;
        const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
        const ratio = el.scrollLeft / maxScroll;
        setActiveCategorySlide(Math.round(ratio * Math.max(0, featuredCategories.length - 1)));
    };

    useEffect(() => {
        const checkOverflow = () => {
            const el = categorySliderRef.current;
            if (!el) return;
            setCategoryOverflow(el.scrollWidth > el.clientWidth + 4);
        };
        checkOverflow();
        window.addEventListener('resize', checkOverflow);
        return () => window.removeEventListener('resize', checkOverflow);
    }, [featuredCategories.length]);

    useEffect(() => {
        if (!categoryOverflow) return;
        const timer = setInterval(() => {
            scrollCategories('next');
        }, 3500);
        return () => clearInterval(timer);
    }, [categoryOverflow]);

    const resolveSlideProduct = (source: string | undefined, idx: number): Product | null => {
        if (source === 'trending') {
            return trendingProducts[0] ?? featuredProducts[idx] ?? null;
        }
        if (source === 'new_arrivals') {
            return newArrivals[0] ?? featuredProducts[idx] ?? null;
        }
        return featuredProducts[idx] ?? newArrivals[0] ?? null;
    };

    const heroSlides = (heroConfig?.slides ?? []).map((slide, idx) => ({
        ...slide,
        product: resolveSlideProduct(slide.productSource, idx),
    }));

    const voicePromo = heroConfig?.promo_cards?.voice;
    const dealsPromo = heroConfig?.promo_cards?.deals;

    useEffect(() => {
        const timer = setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % heroSlides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [heroSlides.length]);

    const currentSlide = heroSlides[activeSlide] ?? heroSlides[0];

    return (
        <AppLayout title="AI Voice-First E-Commerce">
            {/* Hero Banner Section (Slider Left + Stacked Promo Cards Right) */}
            {currentSlide && (
            <section className="mx-auto max-w-7xl px-3 pt-3 pb-2 sm:px-6 sm:pt-5 sm:pb-4 lg:px-8">
                <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
                    {/* Left Main Hero Carousel */}
                    <div
                        className={`relative h-[270px] overflow-hidden rounded-2xl bg-linear-to-br ${currentSlide.gradient} text-white shadow-sm sm:h-[330px] lg:col-span-8 lg:h-[360px]`}
                    >
                        <div className="grid h-full items-center gap-4 p-5 sm:grid-cols-12 sm:p-8 lg:p-10">
                            <div className="z-10 space-y-2.5 sm:col-span-7 sm:space-y-4">
                                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                                    <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                                    <span>{currentSlide.badge}</span>
                                </div>

                                <h1 className="line-clamp-2 text-xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
                                    {currentSlide.title}
                                </h1>

                                <p className="line-clamp-2 max-w-md text-xs text-white/80 sm:text-sm">
                                    {currentSlide.subtitle}
                                </p>

                                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                    <Link href={currentSlide.ctaHref}>
                                        <Button
                                            size="sm"
                                            className="h-9 bg-emerald-500 px-4 text-xs font-semibold text-white hover:bg-emerald-600 sm:h-10 sm:px-5 sm:text-sm"
                                        >
                                            {currentSlide.ctaLabel}
                                            <ArrowRight className="h-4 w-4" />
                                        </Button>
                                    </Link>
                                    {currentSlide.secondaryVoice && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            className="h-9 border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 hover:text-white sm:h-10 sm:px-4 sm:text-sm"
                                            onClick={() => {
                                                if (typeof window !== 'undefined') {
                                                    window.dispatchEvent(new CustomEvent('voxcart:open-voice'));
                                                }
                                            }}
                                        >
                                            <Mic className="h-3.5 w-3.5" />
                                            Try Voice AI
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {currentSlide.product && (
                                <div className="hidden sm:col-span-5 sm:flex sm:justify-end">
                                    <Link
                                        href={`/products/${currentSlide.product.slug}`}
                                        className="group relative block h-48 w-48 overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-2 backdrop-blur-xs transition-transform hover:scale-105 lg:h-56 lg:w-56"
                                    >
                                        {currentSlide.product.primary_image ? (
                                            <img
                                                src={currentSlide.product.primary_image}
                                                alt={currentSlide.product.name}
                                                className="h-full w-full rounded-xl object-cover"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-xs text-white/70">
                                                Featured
                                            </div>
                                        )}
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Carousel Left / Right Arrows */}
                        <button
                            type="button"
                            onClick={() =>
                                setActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                            }
                            aria-label="Previous slide"
                            className="absolute left-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md transition-transform hover:scale-105 sm:left-3 sm:h-9 sm:w-9"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                            aria-label="Next slide"
                            className="absolute right-2.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md transition-transform hover:scale-105 sm:right-3 sm:h-9 sm:w-9"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>

                        {/* Carousel Dot Indicators */}
                        <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5">
                            {heroSlides.map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setActiveSlide(idx)}
                                    aria-label={`Go to slide ${idx + 1}`}
                                    className={`h-1.5 rounded-full transition-all ${
                                        activeSlide === idx ? 'w-6 bg-emerald-400' : 'w-1.5 bg-white/50 hover:bg-white/80'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Right Two Stacked Promo Cards (1-col on mobile, 2-col on tablet, stacked on desktop) */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-4 lg:h-[360px] lg:grid-cols-1 lg:grid-rows-2 lg:gap-4">
                        {/* Top Right Promo Card */}
                        {voicePromo && (
                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    window.dispatchEvent(new CustomEvent('voxcart:open-voice'));
                                }
                            }}
                            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-200/70 text-left transition-all hover:shadow-md ${
                                voicePromo.mode === 'image' || voicePromo.mode === 'video'
                                    ? 'h-40 bg-zinc-900 p-0 lg:h-full'
                                    : 'bg-linear-to-br from-emerald-50 to-teal-100/70 p-4 sm:p-5'
                            }`}
                        >
                            {voicePromo.mode === 'image' && voicePromo.mediaUrl ? (
                                <img
                                    src={voicePromo.mediaUrl}
                                    alt={voicePromo.title || 'Promo banner'}
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                            ) : voicePromo.mode === 'video' && voicePromo.mediaUrl ? (
                                <video
                                    src={voicePromo.mediaUrl}
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <>
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                            {voicePromo.badge}
                                        </span>
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs transition-transform group-hover:scale-110">
                                            <Mic className="h-4 w-4" />
                                        </span>
                                    </div>
                                    <div className="mt-3">
                                        <h2 className="text-sm font-bold text-zinc-900 sm:text-base">{voicePromo.title}</h2>
                                        <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-600 sm:text-xs">
                                            {voicePromo.subtitle}
                                        </p>
                                    </div>
                                </>
                            )}
                        </button>
                        )}

                        {/* Bottom Right Promo Card */}
                        {dealsPromo && (
                        <Link
                            href={dealsPromo.href || '/products?featured=1'}
                            className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-200/70 text-left transition-all hover:shadow-md ${
                                dealsPromo.mode === 'image' || dealsPromo.mode === 'video'
                                    ? 'h-40 bg-zinc-900 p-0 lg:h-full'
                                    : 'bg-linear-to-br from-amber-50 to-orange-100/70 p-4 sm:p-5'
                            }`}
                        >
                            {dealsPromo.mode === 'image' && dealsPromo.mediaUrl ? (
                                <img
                                    src={dealsPromo.mediaUrl}
                                    alt={dealsPromo.title || 'Promo banner'}
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                            ) : dealsPromo.mode === 'video' && dealsPromo.mediaUrl ? (
                                <video
                                    src={dealsPromo.mediaUrl}
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <>
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="rounded-full bg-orange-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                            {dealsPromo.badge}
                                        </span>
                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-600 text-white shadow-xs transition-transform group-hover:scale-110">
                                            <Zap className="h-4 w-4" />
                                        </span>
                                    </div>
                                    <div className="mt-3">
                                        <h2 className="text-sm font-bold text-zinc-900 sm:text-base">{dealsPromo.title}</h2>
                                        <div className="mt-1 flex items-center gap-3 text-[11px] font-medium text-zinc-700 sm:text-xs">
                                            {(dealsPromo.highlights ?? []).slice(0, 2).map((item, idx) => (
                                                <span key={item} className="flex items-center gap-1">
                                                    {idx === 0 ? (
                                                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Truck className="h-3.5 w-3.5 text-orange-600" />
                                                    )}
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </>
                            )}
                        </Link>
                        )}
                    </div>
                </div>
            </section>
            )}

            {featuredCategories.length > 0 && (
                <section className="mx-auto max-w-7xl px-3 py-2.5 sm:px-6 sm:py-4 lg:px-8">
                    <div className="mb-2.5 flex items-center justify-between">
                        <h2 className="text-lg font-bold text-foreground sm:text-xl">Shop by Category</h2>
                        {categoryOverflow && (
                            <div className="flex items-center gap-1.5 lg:hidden">
                                <button
                                    type="button"
                                    onClick={() => scrollCategories('prev')}
                                    aria-label="Previous categories"
                                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white text-emerald-700 shadow-xs transition-colors hover:bg-emerald-50"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => scrollCategories('next')}
                                    aria-label="Next categories"
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs transition-colors hover:bg-emerald-700"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        )}
                        <Link
                            href="/products"
                            className="hidden text-xs font-medium text-primary hover:underline sm:text-sm lg:inline-block"
                        >
                            View all
                        </Link>
                    </div>
                    <div
                        ref={categorySliderRef}
                        onScroll={handleCategoryScroll}
                        className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-3 lg:flex-wrap lg:justify-center lg:overflow-visible [&::-webkit-scrollbar]:hidden"
                    >
                        {featuredCategories.map((cat) => (
                            <Link
                                key={cat.id}
                                href={`/products?category=${cat.slug}`}
                                className="group flex w-[calc((100%-20px)/3)] min-w-[104px] shrink-0 snap-start flex-col items-center justify-between rounded-xl border border-border/70 bg-card p-2.5 text-center shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md sm:w-32 sm:p-3.5"
                            >
                                <div className="flex h-14 w-full items-center justify-center overflow-hidden rounded-lg sm:h-18">
                                    <img
                                        src={cat.image_url || '/images/category-placeholder.svg'}
                                        alt={cat.name}
                                        loading="lazy"
                                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                                    />
                                </div>
                                <h3 className="mt-2 line-clamp-1 text-[11px] font-semibold uppercase tracking-wide text-foreground sm:text-xs">
                                    {cat.name}
                                </h3>
                            </Link>
                        ))}
                    </div>

                    {categoryOverflow && featuredCategories.length > 1 && (
                        <div className="mt-2 flex items-center justify-center gap-1.5 lg:hidden">
                            {featuredCategories.map((cat, idx) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    aria-label={`Category slide ${idx + 1}`}
                                    onClick={() => {
                                        const el = categorySliderRef.current;
                                        if (!el) return;
                                        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
                                        const target =
                                            featuredCategories.length > 1
                                                ? (idx / (featuredCategories.length - 1)) * maxScroll
                                                : 0;
                                        el.scrollTo({ left: target, behavior: 'smooth' });
                                    }}
                                    className={`h-1.5 rounded-full transition-all ${
                                        activeCategorySlide === idx
                                            ? 'w-5 bg-emerald-600'
                                            : 'w-1.5 bg-emerald-600/30'
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </section>
            )}

            <section className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8">
                <div className="mb-2.5 flex items-center justify-between sm:mb-4">
                    <h2 className="text-lg font-bold text-foreground sm:text-xl">Featured Products</h2>
                    <Link href="/products?featured=1" className="text-xs font-medium text-primary hover:underline sm:text-sm">
                        View All
                    </Link>
                </div>
                <ProductGrid products={featuredProducts.slice(0, 5)} columns={5} />
            </section>

            {trendingProducts.length > 0 && (
                <section className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8">
                    <div className="mb-2.5 flex items-center justify-between sm:mb-4">
                        <h2 className="text-lg font-bold text-foreground sm:text-xl">Trending Now</h2>
                        <Link href="/products?sort=popular" className="text-xs font-medium text-primary hover:underline sm:text-sm">
                            View All
                        </Link>
                    </div>
                    <ProductGrid products={trendingProducts.slice(0, 5)} columns={5} />
                </section>
            )}

            {newArrivals.length > 0 && (
                <section className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-6 lg:px-8">
                    <div className="mb-2.5 flex items-center justify-between sm:mb-4">
                        <h2 className="text-lg font-bold text-foreground sm:text-xl">New Arrivals</h2>
                        <Link href="/products?sort=newest" className="text-xs font-medium text-primary hover:underline sm:text-sm">
                            View All
                        </Link>
                    </div>
                    <ProductGrid products={newArrivals.slice(0, 5)} columns={5} />
                </section>
            )}
        </AppLayout>
    );
}
