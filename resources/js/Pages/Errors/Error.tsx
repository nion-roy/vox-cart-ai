import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Clock,
    FileQuestion,
    Home,
    ServerCrash,
    ShieldAlert,
    ShoppingBag,
    Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ErrorPageProps {
    status: number;
}

const errorMeta: Record<
    number,
    {
        title: string;
        description: string;
        icon: React.ComponentType<{ className?: string }>;
        accentClass: string;
    }
> = {
    403: {
        title: 'Access Forbidden',
        description: 'You do not have permission to view this page or perform this action.',
        icon: ShieldAlert,
        accentClass: 'bg-rose-50 text-rose-600 border-rose-200',
    },
    404: {
        title: 'Page Not Found',
        description:
            'The page you are looking for does not exist, has been moved, or your cart is currently empty.',
        icon: FileQuestion,
        accentClass: 'bg-indigo-50 text-primary border-indigo-200',
    },
    419: {
        title: 'Session Expired',
        description: 'Your session timed out for security. Please refresh the page and try again.',
        icon: Clock,
        accentClass: 'bg-amber-50 text-amber-600 border-amber-200',
    },
    500: {
        title: 'Server Error',
        description: 'Something went wrong on our server. Please try again in a few moments.',
        icon: ServerCrash,
        accentClass: 'bg-rose-50 text-rose-600 border-rose-200',
    },
    503: {
        title: 'Service Unavailable',
        description: 'We are currently performing scheduled maintenance. Please check back shortly.',
        icon: Wrench,
        accentClass: 'bg-slate-100 text-slate-700 border-slate-200',
    },
};

export default function Error({ status }: ErrorPageProps) {
    const meta = errorMeta[status] ?? {
        title: 'Unexpected Error',
        description: 'An unexpected error occurred. Please return home or try again.',
        icon: ServerCrash,
        accentClass: 'bg-slate-100 text-slate-700 border-slate-200',
    };

    const Icon = meta.icon;

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
            <Head title={`${status} · ${meta.title}`} />

            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
                <div
                    className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border ${meta.accentClass}`}
                >
                    <Icon className="h-8 w-8" />
                </div>

                <p className="mt-5 font-mono text-sm font-bold tracking-widest text-muted-foreground">
                    ERROR {status}
                </p>
                <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">{meta.title}</h1>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{meta.description}</p>

                <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => window.history.back()}
                        className="gap-1.5"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Go Back
                    </Button>
                    <Link href="/">
                        <Button className="gap-1.5">
                            <Home className="h-4 w-4" />
                            Home
                        </Button>
                    </Link>
                    <Link href="/products">
                        <Button variant="secondary" className="gap-1.5">
                            <ShoppingBag className="h-4 w-4" />
                            Catalog
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}
