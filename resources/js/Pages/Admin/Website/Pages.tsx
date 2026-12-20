import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { FileText, Plus, Save, Trash2, ExternalLink } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RichTextEditor } from '@/components/ui/rich-text-editor';

interface BlogPostItem {
    id: number;
    title: string;
    excerpt: string;
    tag: string;
    date: string;
}

interface WebsitePageData {
    slug: string;
    title: string;
    subtitle?: string;
    content?: string;
    support_email?: string;
    posts?: BlogPostItem[];
}

const PAGE_TABS = [
    { slug: 'about', label: 'About Us', publicUrl: '/about' },
    { slug: 'contact', label: 'Contact Us', publicUrl: '/contact' },
    { slug: 'returns', label: 'Returns & Refunds', publicUrl: '/returns-refunds' },
    { slug: 'shipping', label: 'Shipping', publicUrl: '/shipping-policy' },
    { slug: 'terms', label: 'Terms & Conditions', publicUrl: '/terms' },
    { slug: 'privacy', label: 'Privacy Policy', publicUrl: '/privacy' },
] as const;

export default function WebsitePages({ pages }: { pages: Record<string, WebsitePageData> }) {
    const [activeSlug, setActiveSlug] = useState<string>('about');
    const [drafts, setDrafts] = useState<Record<string, WebsitePageData>>(pages);
    const [saving, setSaving] = useState(false);

    const current = drafts[activeSlug] ?? {
        slug: activeSlug,
        title: '',
        subtitle: '',
        content: '',
    };

    const currentTab = PAGE_TABS.find((t) => t.slug === activeSlug) ?? PAGE_TABS[0];

    const updateCurrent = (patch: Partial<WebsitePageData>) => {
        setDrafts((prev) => ({
            ...prev,
            [activeSlug]: { ...current, ...patch },
        }));
    };

    const addBlogPost = () => {
        const posts = current.posts ?? [];
        updateCurrent({
            posts: [
                {
                    id: Date.now(),
                    title: '',
                    excerpt: '',
                    tag: 'Guide',
                    date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                },
                ...posts,
            ],
        });
    };

    const updateBlogPost = (idx: number, patch: Partial<BlogPostItem>) => {
        const posts = current.posts ?? [];
        updateCurrent({
            posts: posts.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
        });
    };

    const removeBlogPost = (idx: number) => {
        const posts = current.posts ?? [];
        updateCurrent({
            posts: posts.filter((_, i) => i !== idx),
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        router.post(
            `/admin/website/pages/${activeSlug}`,
            {
                title: current.title,
                subtitle: current.subtitle ?? '',
                content: current.content ?? '',
                support_email: current.support_email ?? '',
                posts: current.posts ?? [],
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            }
        );
    };

    return (
        <AdminLayout title="Website Pages" subtitle="Manage About, Contact, Blog, Shipping, Returns, Terms & Privacy">
            <div className="space-y-6">
                <div className="flex flex-wrap gap-2">
                    {PAGE_TABS.map((tab) => (
                        <button
                            key={tab.slug}
                            type="button"
                            onClick={() => setActiveSlug(tab.slug)}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                                activeSlug === tab.slug
                                    ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                    : 'border-border bg-card text-foreground hover:bg-muted'
                            }`}
                        >
                            <FileText className="h-3.5 w-3.5" />
                            {tab.label}
                        </button>
                    ))}
                </div>

                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <FileText className="h-4 w-4 text-primary" />
                            Edit: {currentTab.label}
                        </CardTitle>
                        <a
                            href={currentTab.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                            View Page
                            <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Page Title</Label>
                                    <Input
                                        value={current.title}
                                        onChange={(e) => updateCurrent({ title: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Subtitle</Label>
                                    <Input
                                        value={current.subtitle ?? ''}
                                        onChange={(e) => updateCurrent({ subtitle: e.target.value })}
                                    />
                                </div>
                            </div>

                            {activeSlug === 'contact' && (
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Support Email</Label>
                                    <Input
                                        type="email"
                                        value={current.support_email ?? ''}
                                        onChange={(e) => updateCurrent({ support_email: e.target.value })}
                                        placeholder="support@voxcart.ai"
                                    />
                                </div>
                            )}

                            {activeSlug !== 'blog' && (
                                <div className="space-y-1.5">
                                    <Label className="text-xs">Page Content (Rich Text / HTML)</Label>
                                    <RichTextEditor
                                        key={activeSlug}
                                        value={current.content ?? ''}
                                        onChange={(html) => updateCurrent({ content: html })}
                                        placeholder="Design and format your page content..."
                                        minHeight={340}
                                    />
                                </div>
                            )}

                            {activeSlug === 'blog' && (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-semibold">Blog Posts</Label>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={addBlogPost}
                                            className="gap-1.5"
                                        >
                                            <Plus className="h-3.5 w-3.5" />
                                            Add Post
                                        </Button>
                                    </div>
                                    <div className="space-y-3">
                                        {(current.posts ?? []).map((post, idx) => (
                                            <div
                                                key={post.id}
                                                className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-bold text-primary">
                                                        Post #{idx + 1}
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => removeBlogPost(idx)}
                                                        className="h-7 gap-1 text-xs text-destructive hover:text-destructive"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                        Remove
                                                    </Button>
                                                </div>
                                                <div className="grid gap-2.5 sm:grid-cols-3">
                                                    <Input
                                                        value={post.title}
                                                        onChange={(e) =>
                                                            updateBlogPost(idx, { title: e.target.value })
                                                        }
                                                        placeholder="Post title"
                                                        className="sm:col-span-2"
                                                        required
                                                    />
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <Input
                                                            value={post.tag}
                                                            onChange={(e) =>
                                                                updateBlogPost(idx, { tag: e.target.value })
                                                            }
                                                            placeholder="Tag"
                                                            required
                                                        />
                                                        <Input
                                                            value={post.date}
                                                            onChange={(e) =>
                                                                updateBlogPost(idx, { date: e.target.value })
                                                            }
                                                            placeholder="Date"
                                                            required
                                                        />
                                                    </div>
                                                </div>
                                                <Textarea
                                                    rows={2}
                                                    value={post.excerpt}
                                                    onChange={(e) =>
                                                        updateBlogPost(idx, { excerpt: e.target.value })
                                                    }
                                                    placeholder="Short excerpt..."
                                                    required
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <Button type="submit" disabled={saving} loading={saving} className="gap-1.5">
                                {!saving && <Save className="h-4 w-4" />}
                                {saving ? 'Saving...' : `Save ${currentTab.label}`}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
