import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ShieldCheck, Mic, Truck, ArrowRight } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { Button } from '@/components/ui/button';
import type { PageProps } from '@/types';

export default function About() {
    const { app } = usePage<PageProps>().props;

    return (
        <AppLayout title="About Us">
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: 'About Us' }]} />

                <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">About {app.name}</h1>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                        {app.name} is an AI voice-first e-commerce platform built for fast, natural shopping in Bangla,
                        English, and Banglish. We combine verified product inventory, transparent pricing, and
                        voice-assisted discovery so you can find what you need and order in seconds.
                    </p>

                    <div className="mt-8 grid gap-4 sm:grid-cols-3">
                        <div className="rounded-xl border border-border bg-background p-4">
                            <Mic className="h-6 w-6 text-primary" />
                            <h2 className="mt-3 text-sm font-semibold text-foreground">Voice-First Discovery</h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Search, compare products, and add to cart naturally by speaking.
                            </p>
                        </div>
                        <div className="rounded-xl border border-border bg-background p-4">
                            <ShieldCheck className="h-6 w-6 text-emerald-600" />
                            <h2 className="mt-3 text-sm font-semibold text-foreground">100% Verified Stock</h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Real-time inventory tracking with authentic product guarantees.
                            </p>
                        </div>
                        <div className="rounded-xl border border-border bg-background p-4">
                            <Truck className="h-6 w-6 text-orange-600" />
                            <h2 className="mt-3 text-sm font-semibold text-foreground">Nationwide Delivery</h2>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Fast Cash on Delivery and secure online payments across Bangladesh.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8">
                        <Link href="/products">
                            <Button>
                                Browse Catalog
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
