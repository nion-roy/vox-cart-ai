import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    Eye,
    Filter,
    LayoutTemplate,
    Pencil,
    Plus,
    RotateCcw,
    Trash2,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import type { LandingSection } from '@/components/storefront/LandingPageRenderer';

interface LandingPageRow {
    id: number;
    title: string;
    slug: string;
    meta_description: string | null;
    sections: LandingSection[];
    is_published: boolean;
    updated_at: string;
}

interface LandingBuilderProps {
    pages: LaravelPaginator<LandingPageRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function AdminLandingBuilder({ pages, filters = {} }: LandingBuilderProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingPage, setDeletingPage] = useState<LandingPageRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const confirmDelete = () => {
        if (!deletingPage) return;
        setDeleteProcessing(true);
        router.delete(`/admin/website/landing-builder/${deletingPage.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleteProcessing(false);
                setDeleteOpen(false);
            },
        });
    };

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/website/landing-builder',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: pages?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/website/landing-builder');
    };

    const currentPage = pages.current_page ?? 1;
    const perPage = pages.per_page ?? 10;

    return (
        <AdminLayout
            title="Landing Page Builder"
            subtitle="Build campaign landing pages with real-time live preview"
            headerActions={
                <Button asChild>
                    <Link href="/admin/website/landing-builder/create">
                        <Plus />
                        Create Landing Page
                    </Link>
                </Button>
            }
        >
            <Card className="h-fit overflow-hidden p-0">
                <div className="border-b border-slate-100 bg-white p-4">
                    <form
                        onSubmit={handleFilter}
                        className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                    >
                        <TableSearch
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search landing pages by title or slug..."
                            perPage={perPage}
                        />
                        <div className="w-full sm:w-44">
                            <SearchableSelect
                                value={status}
                                onChange={setStatus}
                                placeholder="All Statuses"
                                allowClear
                                options={[
                                    { value: 'published', label: 'Published' },
                                    { value: 'draft', label: 'Draft' },
                                ]}
                            />
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Button type="submit">
                                <Filter />
                                Filter
                            </Button>
                            <Button type="button" variant="secondary" onClick={handleReset}>
                                <RotateCcw />
                                Reset
                            </Button>
                        </div>
                    </form>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Page Title</th>
                                <th className="px-4 py-3">Public URL</th>
                                <th className="px-4 py-3 text-center">Sections</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {pages.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-slate-400">
                                        <LayoutTemplate size={32} className="mx-auto mb-2 text-slate-300" />
                                        No landing pages yet. Click &quot;Create Landing Page&quot; to build one.
                                    </td>
                                </tr>
                            ) : (
                                pages.data.map((item, idx) => (
                                    <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-semibold text-slate-900">{item.title}</p>
                                            {item.meta_description && (
                                                <p className="line-clamp-1 text-[11px] text-slate-500">
                                                    {item.meta_description}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-primary">/lp/{item.slug}</td>
                                        <td className="px-4 py-3 text-center font-mono">
                                            {Array.isArray(item.sections) ? item.sections.length : 0}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={item.is_published ? 'success' : 'secondary'}>
                                                {item.is_published ? 'Published' : 'Draft'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {item.is_published && (
                                                    <Button asChild size="icon" variant="outline" title="View Live Page">
                                                        <a
                                                            href={`/lp/${item.slug}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            <Eye />
                                                        </a>
                                                    </Button>
                                                )}
                                                <Button asChild size="icon" variant="outline" title="Edit in Builder">
                                                    <Link href={`/admin/website/landing-builder/${item.id}/edit`}>
                                                        <Pencil />
                                                    </Link>
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingPage(item);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Landing Page"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={pages} />
            </Card>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Landing Page"
                itemName={deletingPage?.title}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
