import React from 'react';
import { usePage } from '@inertiajs/react';
import { AppLayout } from '@/Layouts/AppLayout';
import { CustomerSidebar } from '@/components/customer/CustomerSidebar';
import type { PageProps } from '@/types';

interface CustomerLayoutProps {
    title: string;
    children: React.ReactNode;
}

export function CustomerLayout({ title, children }: CustomerLayoutProps) {
    const page = usePage<PageProps>();
    const currentUrl = page.url || '';
    const user = page.props?.auth?.user;

    const openVoice = () => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('voxcart:open-voice'));
        }
    };

    return (
        <AppLayout title={title}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 print:max-w-none print:p-0">
                <div className="grid gap-6 lg:grid-cols-12 lg:gap-8 print:block">
                    <CustomerSidebar
                        currentUrl={currentUrl}
                        userName={user?.name}
                        userEmail={user?.email}
                        userAvatar={user?.avatar_url}
                        onOpenVoice={openVoice}
                    />
                    <div className="min-w-0 lg:col-span-9">{children}</div>
                </div>
            </div>
        </AppLayout>
    );
}
