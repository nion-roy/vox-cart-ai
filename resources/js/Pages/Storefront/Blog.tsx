import React from 'react';
import { Link } from '@inertiajs/react';
import { Calendar, ArrowRight, Eye, Newspaper } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';

interface BlogPostItem {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    image_url: string | null;
    view_count?: number;
    published_at: string | null;
    created_at: string;
    tag: string | null;
}

interface BlogPageProps {
    page: {
        title: string;
        subtitle?: string;
    };
    posts: BlogPostItem[];
}

export default function Blog({ page, posts = [] }: BlogPageProps) {
    return (
        <AppLayout title={page.title}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: page.title }]} />

                <div className="mb-8 overflow-hidden rounded-2xl bg-linear-to-br from-zinc-900 via-neutral-800 to-zinc-900 px-6 py-8 text-white shadow-xs sm:px-10 sm:py-10">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                        <Newspaper className="h-3.5 w-3.5 text-emerald-300" />
                        Blog &amp; Guides
                    </span>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
                    {page.subtitle && <p className="mt-2 max-w-2xl text-sm text-white/80 sm:text-base">{page.subtitle}</p>}
                </div>

                {posts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
                        No blog posts published yet.
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
                        {posts.map((post) => (
                            <article
                                key={post.id}
                                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-2xs transition-all hover:border-primary/40 hover:shadow-md sm:rounded-2xl"
                            >
                                <div>
                                    <Link
                                        href={`/blog/${post.slug}`}
                                        className="block aspect-video overflow-hidden bg-linear-to-br from-primary/10 via-muted to-primary/5"
                                    >
                                        {post.image_url ? (
                                            <img
                                                src={post.image_url}
                                                alt={post.title}
                                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center text-primary/40">
                                                <Newspaper className="h-8 w-8 sm:h-10 sm:w-10" />
                                            </div>
                                        )}
                                    </Link>
                                    <div className="p-3 sm:p-5">
                                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-muted-foreground sm:text-xs">
                                            {post.tag ? (
                                                <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold text-primary sm:px-2.5">
                                                    {post.tag}
                                                </span>
                                            ) : (
                                                <span />
                                            )}
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                                {new Date(post.published_at || post.created_at).toLocaleDateString()}
                                            </span>
                                        </div>
                                        <Link href={`/blog/${post.slug}`}>
                                            <h2 className="mt-2 line-clamp-2 text-xs font-bold text-foreground transition-colors group-hover:text-primary sm:mt-3 sm:text-base">
                                                {post.title}
                                            </h2>
                                        </Link>
                                        {post.excerpt && (
                                            <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground sm:mt-2 sm:line-clamp-3 sm:text-sm">
                                                {post.excerpt}
                                            </p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center justify-between border-t border-border px-3 py-2.5 sm:px-5 sm:py-3.5">
                                    <Link
                                        href={`/blog/${post.slug}`}
                                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline sm:text-xs"
                                    >
                                        Read Article
                                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5" />
                                    </Link>
                                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground sm:text-xs">
                                        <Eye className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                        {(post.view_count ?? 0).toLocaleString()}
                                    </span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
