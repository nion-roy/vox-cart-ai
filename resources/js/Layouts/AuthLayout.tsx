import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { Mic } from 'lucide-react';
import type { PageProps } from '@/types';

interface AuthLayoutProps {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
    const { app } = usePage<PageProps>().props;

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
            <Head title={title} />
            <Link href="/" className="mb-6 flex items-center gap-2.5 font-bold text-foreground">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                    <Mic className="h-5 w-5" />
                </span>
                <span className="text-xl">{app.name}</span>
            </Link>
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
                <div className="mb-6">
                    <h1 className="text-xl font-bold text-foreground">{title}</h1>
                    {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
                </div>
                {children}
            </div>
        </div>
    );
}
