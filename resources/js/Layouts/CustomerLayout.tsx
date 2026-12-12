import React from 'react';
import { Link } from '@inertiajs/react';
import { Package, MapPin, User } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';

interface CustomerLayoutProps {
    title: string;
    children: React.ReactNode;
}

export function CustomerLayout({ title, children }: CustomerLayoutProps) {
    return (
        <AppLayout title={title}>
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
                <aside className="space-y-1 lg:col-span-1">
                    <Link
                        href="/orders"
                        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground hover:bg-card"
                    >
                        <Package className="h-4 w-4 text-primary" />
                        My Orders
                    </Link>
                    <Link
                        href="/account/addresses"
                        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground hover:bg-card"
                    >
                        <MapPin className="h-4 w-4 text-primary" />
                        Saved Addresses
                    </Link>
                    <Link
                        href="/account/profile"
                        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground hover:bg-card"
                    >
                        <User className="h-4 w-4 text-primary" />
                        Profile & Language
                    </Link>
                </aside>
                <div className="lg:col-span-3">{children}</div>
            </div>
        </AppLayout>
    );
}
