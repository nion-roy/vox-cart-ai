import React from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Clock,
    Compass,
    Home,
    RefreshCw,
    ServerCrash,
    ShieldAlert,
    ShoppingBag,
    Sparkles,
    Wrench,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';

interface ErrorPageProps {
    status: number;
}

const errorMeta: Record<
    number,
    {
        badge: string;
        title: string;
        description: string;
        icon: React.ComponentType<{ className?: string }>;
        glowClass: string;
        badgeClass: string;
        iconBoxClass: string;
        codeGradientClass: string;
    }
> = {
    403: {
        badge: 'Restricted Area',
        title: 'Access Forbidden',
        description:
            'You do not have permission to view this page or perform this action. If you believe this is a mistake, contact support.',
        icon: ShieldAlert,
        glowClass: 'from-rose-500/20 via-orange-500/10 to-transparent',
        badgeClass: 'border-rose-200/80 bg-rose-50/90 text-rose-700',
        iconBoxClass: 'bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-rose-500/25',
        codeGradientClass: 'from-rose-600 via-rose-500 to-orange-500',
    },
    404: {
        badge: 'Route Not Found',
        title: 'Lost in the aisle?',
        description:
            "We couldn't find the page you're looking for. It may have been moved, removed, or the link might be outdated.",
        icon: Compass,
        glowClass: 'from-indigo-500/20 via-violet-500/10 to-transparent',
        badgeClass: 'border-indigo-200/80 bg-indigo-50/90 text-indigo-700',
        iconBoxClass: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-indigo-500/25',
        codeGradientClass: 'from-indigo-600 via-violet-600 to-purple-500',
    },
    419: {
        badge: 'Token Expired',
        title: 'Session Expired',
        description:
            'Your security session timed out due to inactivity. Refresh the page and try your request again.',
        icon: Clock,
        glowClass: 'from-amber-500/20 via-yellow-500/10 to-transparent',
        badgeClass: 'border-amber-200/80 bg-amber-50/90 text-amber-700',
        iconBoxClass: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/25',
        codeGradientClass: 'from-amber-600 via-orange-500 to-amber-500',
    },
    500: {
        badge: 'Internal Error',
        title: 'Something went wrong',
        description:
            'Our servers ran into an unexpected issue. Our team has been notified—please try again in a moment.',
        icon: ServerCrash,
        glowClass: 'from-rose-500/20 via-pink-500/10 to-transparent',
        badgeClass: 'border-rose-200/80 bg-rose-50/90 text-rose-700',
        iconBoxClass: 'bg-gradient-to-br from-rose-600 to-pink-600 text-white shadow-rose-500/25',
        codeGradientClass: 'from-rose-600 via-pink-600 to-rose-500',
    },
    503: {
        badge: 'Maintenance',
        title: 'Be right back',
        description:
            'We are currently performing scheduled maintenance to improve your experience. Please check back shortly.',
        icon: Wrench,
        glowClass: 'from-slate-500/20 via-indigo-500/10 to-transparent',
        badgeClass: 'border-slate-200/80 bg-slate-100/90 text-slate-700',
        iconBoxClass: 'bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-slate-500/25',
        codeGradientClass: 'from-slate-700 via-slate-600 to-slate-500',
    },
};

export default function Error({ status }: ErrorPageProps) {
    const meta = errorMeta[status] ?? {
        badge: 'Error',
        title: 'Unexpected Error',
        description: 'An unexpected error occurred. Please return home or try again.',
        icon: ServerCrash,
        glowClass: 'from-slate-500/20 via-indigo-500/10 to-transparent',
        badgeClass: 'border-slate-200/80 bg-slate-100/90 text-slate-700',
        iconBoxClass: 'bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-slate-500/25',
        codeGradientClass: 'from-slate-700 via-slate-600 to-slate-500',
    };

    const Icon = meta.icon;

    return (
        <AppLayout title={`${status} · ${meta.title}`}>
            <section className="relative flex min-h-[58vh] flex-col items-center justify-center overflow-hidden bg-slate-50/80 px-4 py-12 sm:py-16">
                {/* Subtle grid & ambient gradient backdrop */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[length:3.5rem_3.5rem] opacity-35 [mask-image:radial-gradient(ellipse_65%_55%_at_50%_45%,#000_60%,transparent_100%)]"
                />
                <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute top-1/2 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br ${meta.glowClass} blur-3xl`}
                />

                <div className="relative z-10 mx-auto w-full max-w-xl text-center">
                    {/* Icon + status pill */}
                    <div className="flex flex-col items-center gap-3.5">
                        <div
                            className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg ${meta.iconBoxClass}`}
                        >
                            <Icon className="h-7 w-7" />
                        </div>
                        <span
                            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide ${meta.badgeClass}`}
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
                            HTTP {status} · {meta.badge}
                        </span>
                    </div>

                    {/* Status code + title */}
                    <div className="mt-5">
                        <div
                            aria-hidden="true"
                            className={`select-none bg-gradient-to-br ${meta.codeGradientClass} bg-clip-text text-7xl font-black leading-none tracking-tight text-transparent sm:text-8xl`}
                        >
                            {status}
                        </div>
                        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            {meta.title}
                        </h1>
                        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
                            {meta.description}
                        </p>
                    </div>

                    {/* Primary & secondary actions */}
                    <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.history.back()}
                            className="w-full gap-2 rounded-xl border-slate-200 bg-white px-4 py-2.5 text-slate-700 hover:bg-slate-50 sm:w-auto"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Go Back
                        </Button>

                        {status === 419 ? (
                            <Button
                                type="button"
                                onClick={() => window.location.reload()}
                                className="w-full gap-2 rounded-xl px-5 py-2.5 shadow-sm sm:w-auto"
                            >
                                <RefreshCw className="h-4 w-4" />
                                Refresh Page
                            </Button>
                        ) : (
                            <Link href="/" className="w-full sm:w-auto">
                                <Button className="w-full gap-2 rounded-xl px-5 py-2.5 shadow-sm sm:w-auto">
                                    <Home className="h-4 w-4" />
                                    Back to Home
                                </Button>
                            </Link>
                        )}

                        <Link href="/products" className="w-full sm:w-auto">
                            <Button
                                variant="secondary"
                                className="w-full gap-2 rounded-xl px-4 py-2.5 sm:w-auto"
                            >
                                <ShoppingBag className="h-4 w-4" />
                                Browse Catalog
                            </Button>
                        </Link>
                    </div>

                    {/* Quick links footer */}
                    <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-200/70 pt-5 text-xs text-slate-500">
                        <Link
                            href="/products?featured=1"
                            className="font-medium text-slate-600 transition-colors hover:text-indigo-600"
                        >
                            Featured Products
                        </Link>
                        <span className="text-slate-300">•</span>
                        <Link
                            href="/contact"
                            className="inline-flex items-center gap-1 font-medium text-slate-600 transition-colors hover:text-indigo-600"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            Contact Support
                        </Link>
                    </div>
                </div>
            </section>
        </AppLayout>
    );
}
