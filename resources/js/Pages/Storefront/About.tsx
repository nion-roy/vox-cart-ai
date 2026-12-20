import React from 'react';
import { Link } from '@inertiajs/react';
import { ShieldCheck, Mic, Truck, ArrowRight, Sparkles } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { RichHtmlContent } from '@/components/shared/RichHtmlContent';
import { Button } from '@/components/ui/button';

interface AboutPageProps {
    page: {
        title: string;
        subtitle?: string;
        content?: string;
    };
}

export default function About({ page }: AboutPageProps) {
    return (
        <AppLayout title={page.title}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: page.title }]} />

                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    {/* Hero Banner */}
                    <div className="bg-linear-to-br from-emerald-950 via-[#06231d] to-teal-900 px-6 py-8 text-white sm:px-10 sm:py-12">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                            <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                            About Our Store
                        </span>
                        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
                        {page.subtitle && (
                            <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">{page.subtitle}</p>
                        )}
                    </div>

                    <div className="p-6 sm:p-10">
                        <RichHtmlContent content={page.content} />

                        <div className="mt-8 grid gap-4 sm:grid-cols-3">
                            <div className="rounded-2xl border border-border bg-background p-5 transition-all hover:border-primary/40 hover:shadow-sm">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    <Mic className="h-5 w-5" />
                                </span>
                                <h2 className="mt-3.5 text-sm font-bold text-foreground">Voice-First Discovery</h2>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    Search, compare products, and add to cart naturally by speaking in Bangla or English.
                                </p>
                            </div>
                            <div className="rounded-2xl border border-border bg-background p-5 transition-all hover:border-emerald-500/40 hover:shadow-sm">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                                    <ShieldCheck className="h-5 w-5" />
                                </span>
                                <h2 className="mt-3.5 text-sm font-bold text-foreground">100% Verified Stock</h2>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    Real-time inventory tracking with authentic product and warranty guarantees.
                                </p>
                            </div>
                            <div className="rounded-2xl border border-border bg-background p-5 transition-all hover:border-orange-500/40 hover:shadow-sm">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600">
                                    <Truck className="h-5 w-5" />
                                </span>
                                <h2 className="mt-3.5 text-sm font-bold text-foreground">Nationwide Delivery</h2>
                                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    Fast Cash on Delivery and secure online payments across Bangladesh.
                                </p>
                            </div>
                        </div>

                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-muted/30 p-5">
                            <div>
                                <p className="text-sm font-bold text-foreground">Ready to start shopping?</p>
                                <p className="text-xs text-muted-foreground">
                                    Explore our latest collections or ask our Voice AI assistant.
                                </p>
                            </div>
                            <Link href="/products">
                                <Button className="gap-1.5">
                                    Browse Catalog
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
