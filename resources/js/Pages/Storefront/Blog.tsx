import React from 'react';
import { Link } from '@inertiajs/react';
import { Calendar, ArrowRight } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';

const BLOG_POSTS = [
    {
        id: 1,
        title: 'How Voice Commerce Makes Online Shopping Faster in Bangla & English',
        excerpt:
            'Discover how speaking naturally to search, compare specs, and add items to your cart saves time on mobile and desktop.',
        date: 'December 2026',
        tag: 'Voice AI',
    },
    {
        id: 2,
        title: 'Tips for Choosing the Right Smartphone & Accessories for Your Budget',
        excerpt:
            'Use our price range filter, availability check, and side-by-side quick view to pick the best value device.',
        date: 'December 2026',
        tag: 'Buying Guide',
    },
    {
        id: 3,
        title: 'Fast Cash on Delivery & Real-Time Order Tracking Explained',
        excerpt:
            'Learn how we verify stock before dispatch and keep you updated at every step from checkout to doorstep delivery.',
        date: 'December 2026',
        tag: 'Delivery',
    },
];

export default function Blog() {
    return (
        <AppLayout title="Blog">
            <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: 'Blog' }]} />

                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Store Blog &amp; Guides</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Product guides, shopping tips, and platform updates.
                    </p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {BLOG_POSTS.map((post) => (
                        <article
                            key={post.id}
                            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs transition-shadow hover:shadow-md"
                        >
                            <div>
                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-semibold text-primary">
                                        {post.tag}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Calendar className="h-3.5 w-3.5" />
                                        {post.date}
                                    </span>
                                </div>
                                <h2 className="mt-3 text-base font-bold leading-snug text-foreground">
                                    {post.title}
                                </h2>
                                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{post.excerpt}</p>
                            </div>

                            <Link
                                href="/products"
                                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                            >
                                Explore Products
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </article>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
