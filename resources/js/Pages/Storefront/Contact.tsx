import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Phone, MessageCircle, MessageSquare, Mail } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import type { PageProps } from '@/types';

export default function Contact() {
    const { app } = usePage<PageProps>().props;
    const supportPhone = app?.supportPhone || '+8801700000000';
    const supportWhatsapp = (app?.supportWhatsapp || '8801700000000').replace(/\D+/g, '');
    const supportMessenger = app?.supportMessenger || 'voxcart.ai';

    return (
        <AppLayout title="Contact Us">
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: 'Contact Us' }]} />

                <div className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-10">
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Contact Us</h1>
                    <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                        Have questions about an order, product availability, or delivery? Reach our support team
                        directly through any of the channels below.
                    </p>

                    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <a
                            href={`tel:${supportPhone}`}
                            className="flex flex-col rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-sm"
                        >
                            <Phone className="h-5 w-5 text-slate-800" />
                            <span className="mt-3 text-sm font-semibold text-foreground">Phone Support</span>
                            <span className="mt-1 text-xs text-muted-foreground">{supportPhone}</span>
                        </a>

                        <a
                            href={`https://wa.me/${supportWhatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-sm"
                        >
                            <MessageSquare className="h-5 w-5 text-[#25D366]" />
                            <span className="mt-3 text-sm font-semibold text-foreground">WhatsApp</span>
                            <span className="mt-1 text-xs text-muted-foreground">Chat with us on WhatsApp</span>
                        </a>

                        <a
                            href={`https://m.me/${supportMessenger}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex flex-col rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-sm"
                        >
                            <MessageCircle className="h-5 w-5 text-[#0084FF]" />
                            <span className="mt-3 text-sm font-semibold text-foreground">Messenger</span>
                            <span className="mt-1 text-xs text-muted-foreground">Message us on Facebook</span>
                        </a>

                        <a
                            href="mailto:support@voxcart.ai"
                            className="flex flex-col rounded-xl border border-border bg-background p-4 transition-shadow hover:shadow-sm"
                        >
                            <Mail className="h-5 w-5 text-primary" />
                            <span className="mt-3 text-sm font-semibold text-foreground">Email</span>
                            <span className="mt-1 text-xs text-muted-foreground">support@voxcart.ai</span>
                        </a>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
