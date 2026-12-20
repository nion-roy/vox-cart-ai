import React from 'react';
import { Link } from '@inertiajs/react';
import { FileText, MessageCircle } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { RichHtmlContent } from '@/components/shared/RichHtmlContent';
import { Button } from '@/components/ui/button';

interface PolicyPageProps {
    page: {
        slug: string;
        title: string;
        subtitle?: string;
        content?: string;
    };
}

export default function PolicyPage({ page }: PolicyPageProps) {
    return (
        <AppLayout title={page.title}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: page.title }]} />

                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div className="border-b border-border bg-muted/30 px-6 py-7 sm:px-10 sm:py-9">
                        <div className="flex items-start gap-3.5">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <FileText className="h-5 w-5" />
                            </span>
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                    {page.title}
                                </h1>
                                {page.subtitle && (
                                    <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">{page.subtitle}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="p-6 sm:p-10">
                        <RichHtmlContent content={page.content || 'No content available yet.'} />

                        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-muted/30 p-5">
                            <div>
                                <p className="text-sm font-bold text-foreground">Still have questions?</p>
                                <p className="text-xs text-muted-foreground">
                                    Our support team is happy to clarify any policy details.
                                </p>
                            </div>
                            <Link href="/contact">
                                <Button variant="outline" size="sm" className="gap-1.5">
                                    <MessageCircle className="h-4 w-4 text-primary" />
                                    Contact Support
                                </Button>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
