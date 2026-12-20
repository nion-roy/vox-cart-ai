import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, Eye, Filter, Image as ImageIcon, Newspaper, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MediaPicker } from '@/components/ui/media-picker';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { FormModal } from '@/components/shared/FormModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { TableSearch } from '@/components/shared/TableSearch';

interface BlogPostRow {
    id: number;
    title: string;
    slug: string;
    tag: string | null;
    excerpt: string | null;
    content: string | null;
    image_url: string | null;
    view_count?: number;
    is_published: boolean;
    published_at: string | null;
    created_at: string;
}

interface AdminBlogProps {
    posts: LaravelPaginator<BlogPostRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function AdminWebsiteBlog({ posts, filters = {} }: AdminBlogProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [editingPost, setEditingPost] = useState<BlogPostRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingPost, setDeletingPost] = useState<BlogPostRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm<{
        title: string;
        tag: string;
        excerpt: string;
        content: string;
        image_url: string;
        image_file: File | null;
        is_published: boolean;
    }>({
        title: '',
        tag: '',
        excerpt: '',
        content: '',
        image_url: '',
        image_file: null,
        is_published: true,
    });

    const openCreateModal = () => {
        setModalMode('create');
        setEditingPost(null);
        clearErrors();
        reset();
        setFormOpen(true);
    };

    const openEditModal = (item: BlogPostRow) => {
        setModalMode('edit');
        setEditingPost(item);
        clearErrors();
        setData({
            title: item.title,
            tag: item.tag ?? '',
            excerpt: item.excerpt ?? '',
            content: item.content ?? '',
            image_url: item.image_url ?? '',
            image_file: null,
            is_published: Boolean(item.is_published),
        });
        setFormOpen(true);
    };

    const closeFormModal = () => {
        setFormOpen(false);
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingPost) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));
            post(`/admin/website/blog/${editingPost.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            transform((formData) => formData);
            post('/admin/website/blog', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingPost) return;
        setDeleteProcessing(true);
        router.delete(`/admin/website/blog/${deletingPost.id}`, {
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
            '/admin/website/blog',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: posts?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/website/blog');
    };

    const currentPage = posts.current_page ?? 1;
    const perPage = posts.per_page ?? 10;

    return (
        <AdminLayout
            title="Blog Posts"
            subtitle="Create, edit, and publish website blog articles"
            headerActions={
                <Button onClick={openCreateModal}>
                    <Plus />
                    Create Post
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
                            placeholder="Search posts by title, slug, or tag..."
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
                    <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Post</th>
                                <th className="px-4 py-3">Tag</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3 text-center">Views</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {posts.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-slate-400">
                                        <Newspaper size={32} className="mx-auto mb-2 text-slate-300" />
                                        No blog posts found. Click &quot;Create Post&quot; to add one.
                                    </td>
                                </tr>
                            ) : (
                                posts.data.map((item, idx) => (
                                    <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.title}
                                                        className="h-10 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                                                        <ImageIcon className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <p className="truncate font-semibold text-slate-900">{item.title}</p>
                                                    {item.excerpt && (
                                                        <p className="line-clamp-1 text-[11px] text-slate-500">
                                                            {item.excerpt}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {item.tag ? (
                                                <Badge variant="secondary">{item.tag}</Badge>
                                            ) : (
                                                <span className="text-slate-400">-</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-slate-500">{item.slug}</td>
                                        <td className="px-4 py-3 text-center font-mono text-slate-600">
                                            {(item.view_count ?? 0).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={item.is_published ? 'success' : 'secondary'}>
                                                {item.is_published ? 'Published' : 'Draft'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {item.is_published && (
                                                    <Button asChild size="icon" variant="outline" title="View Post">
                                                        <a
                                                            href={`/blog/${item.slug}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                        >
                                                            <Eye />
                                                        </a>
                                                    </Button>
                                                )}
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openEditModal(item)}
                                                    title="Edit Post"
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingPost(item);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Post"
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

                <Pagination pagination={posts} />
            </Card>

            <FormModal
                open={formOpen}
                onOpenChange={(open) => !open && closeFormModal()}
                title={modalMode === 'edit' ? `Edit Post: ${editingPost?.title ?? ''}` : 'Create Post'}
                maxWidthClass="max-w-3xl"
            >
                <form onSubmit={submitForm} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label className="block" required>
                                Post Title
                            </Label>
                            <Input
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                placeholder="e.g. How Voice AI Makes Shopping Faster"
                                error={errors.title}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Tag</Label>
                            <Input
                                value={data.tag}
                                onChange={(e) => setData('tag', e.target.value)}
                                placeholder="e.g. Voice AI"
                                error={errors.tag}
                            />
                        </div>
                    </div>

                    <MediaPicker
                        label="Cover Image"
                        accept="image"
                        urlValue={data.image_url}
                        fileValue={data.image_file}
                        onUrlChange={(url) => setData('image_url', url)}
                        onFileChange={(file) => setData('image_file', file)}
                        error={errors.image_file || errors.image_url}
                    />

                    <div className="space-y-1.5">
                        <Label className="block">Short Excerpt</Label>
                        <Textarea
                            rows={2}
                            value={data.excerpt}
                            onChange={(e) => setData('excerpt', e.target.value)}
                            placeholder="Short summary (optional)"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label className="block">Content (Rich Text / HTML)</Label>
                        <RichTextEditor
                            key={editingPost ? `edit-${editingPost.id}` : 'create-new'}
                            value={data.content}
                            onChange={(html) => setData('content', html)}
                            placeholder="Write and style your blog article..."
                            minHeight={260}
                        />
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                        <Checkbox
                            checked={data.is_published}
                            onCheckedChange={(v) => setData('is_published', Boolean(v))}
                        />
                        Published
                    </label>

                    <div className="sticky -bottom-5 z-10 -mx-5 flex items-center justify-end gap-2 border-t border-border bg-card px-5 py-3.5 sm:-bottom-6 sm:-mx-6 sm:px-6">
                        <Button type="button" variant="outline" onClick={closeFormModal}>
                            <X />
                            Cancel
                        </Button>
                        <Button type="submit" loading={processing}>
                            {modalMode === 'edit' ? <Check /> : <Plus />}
                            {modalMode === 'edit' ? 'Save Changes' : 'Create Post'}
                        </Button>
                    </div>
                </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Blog Post"
                itemName={deletingPost?.title}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
