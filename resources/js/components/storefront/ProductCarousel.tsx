import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductCard } from '@/components/storefront/ProductCard';
import type { Product } from '@/types';

interface ProductCarouselProps {
    title: string;
    products: Product[];
}

export function ProductCarousel({ title, products }: ProductCarouselProps) {
    const sliderRef = useRef<HTMLDivElement | null>(null);
    const [hasOverflow, setHasOverflow] = useState(false);

    const checkOverflow = useCallback(() => {
        const el = sliderRef.current;
        if (!el) return;
        setHasOverflow(el.scrollWidth - el.clientWidth > 4);
    }, []);

    useEffect(() => {
        checkOverflow();
        if (typeof window === 'undefined') return;
        window.addEventListener('resize', checkOverflow);
        return () => window.removeEventListener('resize', checkOverflow);
    }, [checkOverflow, products.length]);

    const scrollSlider = (direction: 'prev' | 'next') => {
        const el = sliderRef.current;
        if (!el) return;
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll <= 4) return;
        const step = Math.max(220, el.clientWidth * 0.75);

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

    if (products.length === 0) return null;

    return (
        <section className="mt-8 sm:mt-10">
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-foreground sm:text-xl">{title}</h2>
                {hasOverflow && (
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => scrollSlider('prev')}
                            aria-label="Previous products"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground shadow-2xs transition-colors hover:bg-muted"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollSlider('next')}
                            aria-label="Next products"
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-card text-foreground shadow-2xs transition-colors hover:bg-muted"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </div>

            <div
                ref={sliderRef}
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 scroll-smooth [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
            >
                {products.map((item) => (
                    <div
                        key={item.id}
                        className="w-[47.5%] shrink-0 snap-start sm:w-[31.5%] lg:w-[calc((100%-4rem)/5)]"
                    >
                        <ProductCard product={item} />
                    </div>
                ))}
            </div>
        </section>
    );
}
