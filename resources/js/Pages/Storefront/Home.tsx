import React from 'react';
import { Link } from '@inertiajs/react';
import { Mic, ArrowRight, Sparkles, ShieldCheck, Truck } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { ProductGrid } from '@/components/storefront/ProductGrid';
import type { CategorySummary, Product } from '@/types';

interface HomeProps {
    featuredCategories: CategorySummary[];
    featuredProducts: Product[];
    trendingProducts: Product[];
    newArrivals: Product[];
}

export default function Home({
    featuredCategories,
    featuredProducts,
    trendingProducts,
    newArrivals,
}: HomeProps) {
    return (
        <AppLayout title="AI Voice-First E-Commerce">
            <section className="border-b border-border bg-card">
                <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
                    <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
                            <Sparkles className="h-3.5 w-3.5" />
                            Bangla &amp; English Voice Commerce
                        </div>
                        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                            Shop naturally with your voice or browse with precision.
                        </h1>
                        <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
                            Ask VoxCart AI to find Samsung phones under ৳50,000, compare specs, add items to your cart,
                            and track your orders — in Bangla, English, or Banglish.
                        </p>
                        <div className="flex flex-wrap gap-3">
                            <Link href="/products">
                                <Button size="lg">
                                    Browse Catalog
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            </Link>
                            <Button
                                type="button"
                                variant="outline"
                                size="lg"
                                className="gap-2"
                                onClick={() => {
                                    if (typeof window !== 'undefined') {
                                        window.dispatchEvent(new CustomEvent('voxcart:open-voice'));
                                    }
                                }}
                            >
                                <Mic className="h-4 w-4 text-primary" />
                                Try Voice Search
                            </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-4 pt-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Mic className="h-4 w-4 text-primary" />
                                <span>Voice Assistant</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                                <span>Verified Stock</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Truck className="h-4 w-4 text-indigo-600" />
                                <span>Fast COD &amp; Online Pay</span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-3xl border border-border bg-slate-50 p-6 shadow-xs">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <span className="text-sm font-semibold text-foreground">Voice AI Examples</span>
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                    EN / বাংলা
                                </span>
                            </div>
                            <div className="space-y-2.5 text-sm">
                                <div className="rounded-xl bg-card p-3 shadow-2xs">
                                    “Show me Samsung phones and tell me which one is cheaper.”
                                </div>
                                <div className="rounded-xl bg-card p-3 shadow-2xs">
                                    “Add the second one to my cart, I need two of that product.”
                                </div>
                                <div className="rounded-xl bg-card p-3 shadow-2xs">
                                    “আমার অর্ডারটা এখন কোথায় আছে?”
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {featuredCategories.length > 0 && (
                <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-xl font-bold text-foreground">Featured Categories</h2>
                        <Link href="/products" className="text-sm font-medium text-primary hover:underline">
                            View all
                        </Link>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {featuredCategories.map((cat) => (
                            <Link
                                key={cat.id}
                                href={`/products?category=${cat.slug}`}
                                className="flex items-center justify-between rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-sm"
                            >
                                <div>
                                    <h3 className="font-semibold text-foreground">{cat.name}</h3>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {cat.products_count ?? 0} products
                                    </p>
                                </div>
                                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <div className="mb-6 flex items-center justify-between">
                    <h2 className="text-xl font-bold text-foreground">Featured Products</h2>
                    <Link href="/products?featured=1" className="text-sm font-medium text-primary hover:underline">
                        Explore featured
                    </Link>
                </div>
                <ProductGrid products={featuredProducts} />
            </section>

            {trendingProducts.length > 0 && (
                <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-xl font-bold text-foreground">Trending Now</h2>
                        <Link href="/products?sort=popular" className="text-sm font-medium text-primary hover:underline">
                            Best sellers
                        </Link>
                    </div>
                    <ProductGrid products={trendingProducts} />
                </section>
            )}

            {newArrivals.length > 0 && (
                <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <div className="mb-6 flex items-center justify-between">
                        <h2 className="text-xl font-bold text-foreground">New Arrivals</h2>
                        <Link href="/products?sort=newest" className="text-sm font-medium text-primary hover:underline">
                            See newest
                        </Link>
                    </div>
                    <ProductGrid products={newArrivals} />
                </section>
            )}
        </AppLayout>
    );
}
