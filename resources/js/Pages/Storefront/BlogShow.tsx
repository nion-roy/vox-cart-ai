import React from 'react';
import { Link } from '@inertiajs/react';
import { ArrowLeft, Calendar, Eye, ShoppingBag } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { RichHtmlContent } from '@/components/shared/RichHtmlContent';
import { Button } from '@/components/ui/button';

interface BlogShowProps {
    post: {
        id: number;
        title: string;
        slug: string;
        tag: string | null;
        excerpt: string | null;
        content: string | null;
        image_url: string | null;
        view_count?: number;
        published_at: string | null;
        created_at: string;
    };
}

export default function BlogShow({ post }: BlogShowProps) {
    const dateLabel = new Date(post.published_at || post.created_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    });

    return (
        <AppLayout title={post.title}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
                <Breadcrumb
                    className="mb-4"
                    items={[
                        { label: 'Blog', href: '/blog' },
                        { label: post.title },
                    ]}
                />

                <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    {post.image_url && (
                        <div className="aspect-video w-full overflow-hidden bg-slate-100 sm:aspect-21/9">
                            <img
                                src={post.image_url}
                                alt={post.title}
                                className="h-full w-full object-cover"
                            />
                        </div>
                    )}

                    <div className="p-4 sm:p-10">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                {post.tag && (
                                    <span className="rounded-full bg-primary/10 px-3 py-0.5 font-semibold text-primary">
                                        {post.tag}
                                    </span>
                                )}
                                <span className="flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {dateLabel}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Eye className="h-3.5 w-3.5" />
                                    {(post.view_count ?? 0).toLocaleString()} views
                                </span>
                            </div>

                            <Link
                                href="/blog"
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Back to Blog
                            </Link>
                        </div>

                        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                            {post.title}
                        </h1>

                        {post.excerpt && (
                            <p className="mt-3 text-sm font-medium text-muted-foreground sm:text-base">
                                {post.excerpt}
                            </p>
                        )}

                        <div className="mt-6 border-t border-border pt-6">
                            <RichHtmlContent content={post.content || post.excerpt || 'No content available.'} />
                        </div>

                        <div className="mt-8 flex flex-col gap-2.5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <Link href="/blog" className="w-full sm:w-auto">
                                <Button variant="outline" size="sm" className="w-full gap-1.5 sm:w-auto">
                                    <ArrowLeft className="h-4 w-4" />
                                    All Articles
                                </Button>
                            </Link>
                            <Link href="/products" className="w-full sm:w-auto">
                                <Button size="sm" className="w-full gap-1.5 sm:w-auto">
                                    <ShoppingBag className="h-4 w-4" />
                                    Browse Store
                                </Button>
                            </Link>
                        </div>
                    </div>
                </article>
            </div>
        </AppLayout>
    );
}
