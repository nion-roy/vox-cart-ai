import React, { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { cn } from '@/lib/utils';

function Bone({ className }: { className?: string }) {
    return <div className={cn('animate-pulse rounded-lg bg-slate-200/80', className)} />;
}

function AdminDashboardSkeleton() {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5">
                    <Bone className="h-7 w-44" />
                    <Bone className="h-4 w-64" />
                </div>
                <Bone className="h-9 w-32" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4">
                        <div className="flex items-center justify-between">
                            <Bone className="h-4 w-24" />
                            <Bone className="h-8 w-8 rounded-lg" />
                        </div>
                        <Bone className="h-7 w-28" />
                        <Bone className="h-3 w-20" />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5">
                    <Bone className="h-5 w-40" />
                    <Bone className="h-56 w-full rounded-xl" />
                </div>
                <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5">
                    <Bone className="h-5 w-40" />
                    <Bone className="h-56 w-full rounded-xl" />
                </div>
            </div>
        </div>
    );
}

function AdminFormSkeleton() {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <div className="space-y-1.5">
                    <Bone className="h-7 w-48" />
                    <Bone className="h-4 w-72" />
                </div>
                <Bone className="h-9 w-28" />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="space-y-2">
                            <Bone className="h-4 w-28" />
                            <Bone className="h-10 w-full" />
                        </div>
                    ))}
                </div>
                <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5">
                    <Bone className="h-5 w-32" />
                    <Bone className="h-40 w-full rounded-xl" />
                    <Bone className="h-10 w-full" />
                    <Bone className="h-10 w-full" />
                </div>
            </div>
        </div>
    );
}

function AdminTableSkeleton() {
    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5">
                    <Bone className="h-7 w-44" />
                    <Bone className="h-4 w-72" />
                </div>
                <Bone className="h-9 w-32" />
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
                    <Bone className="h-9 flex-1" />
                    <Bone className="h-9 w-full sm:w-44" />
                    <div className="flex gap-2">
                        <Bone className="h-9 w-20" />
                        <Bone className="h-9 w-20" />
                    </div>
                </div>
                <div className="divide-y divide-slate-100 p-4">
                    {Array.from({ length: 7 }).map((_, i) => (
                        <div key={i} className="flex items-center justify-between gap-4 py-3">
                            <div className="flex items-center gap-3">
                                <Bone className="h-4 w-6" />
                                <Bone className="h-9 w-9 rounded-lg" />
                                <div className="space-y-1.5">
                                    <Bone className="h-4 w-36" />
                                    <Bone className="h-3 w-24" />
                                </div>
                            </div>
                            <Bone className="hidden h-5 w-20 rounded-full sm:block" />
                            <div className="flex gap-2">
                                <Bone className="h-8 w-8 rounded-lg" />
                                <Bone className="h-8 w-8 rounded-lg" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function resolveAdminSkeleton(pathname: string): React.ReactNode {
    if (pathname === '/admin' || pathname === '/admin/dashboard') {
        return <AdminDashboardSkeleton />;
    }

    if (
        pathname.endsWith('/create') ||
        pathname.endsWith('/edit') ||
        pathname.startsWith('/admin/settings') ||
        pathname.startsWith('/admin/website/')
    ) {
        return <AdminFormSkeleton />;
    }

    return <AdminTableSkeleton />;
}

export function GlobalSkeletonLoader() {
    const [targetPath, setTargetPath] = useState<string | null>(null);

    useEffect(() => {
        const clearInlineLoading = () => {
            if (typeof document !== 'undefined') {
                document.body.classList.remove('admin-inline-loading');
            }
        };

        const unbindStart = router.on('start', (event) => {
            const pathname = event.detail.visit.url.pathname || '/';
            if (!pathname.startsWith('/admin')) {
                setTargetPath(null);
                clearInlineLoading();
                return;
            }

            const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
            if (currentPath === pathname) {
                setTargetPath(null);
                if (typeof document !== 'undefined') {
                    document.body.classList.add('admin-inline-loading');
                }
                return;
            }

            clearInlineLoading();
            setTargetPath(pathname);
        });

        const unbindFinish = router.on('finish', () => {
            setTargetPath(null);
            clearInlineLoading();
        });

        return () => {
            clearInlineLoading();
            unbindStart();
            unbindFinish();
        };
    }, []);

    if (!targetPath) {
        return null;
    }

    return (
        <div
            aria-busy="true"
            aria-live="polite"
            className="fixed inset-x-0 bottom-0 top-16 z-15 overflow-hidden bg-slate-50 lg:pl-64"
        >
            {resolveAdminSkeleton(targetPath)}
        </div>
    );
}
