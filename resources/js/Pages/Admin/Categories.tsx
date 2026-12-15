import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, Filter, FolderTree, Image as ImageIcon, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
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
import { TableSearch } from '@/components/shared/TableSearch';

interface CategoryRow {
    id: number;
    parent_id: number | null;
    name: string;
    slug: string;
    image_url: string | null;
    description: string | null;
    sort_order: number;
    is_active: boolean;
    is_featured: boolean;
    show_in_navbar: boolean;
    products_count: number;
    parent?: { id: number; name: string } | null;
}

interface CategoriesProps {
    categories: LaravelPaginator<CategoryRow>;
    parentOptions: Array<{ id: number; name: string }>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Categories({ categories, parentOptions, filters = {} }: CategoriesProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [editingCategory, setEditingCategory] = useState<CategoryRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingCategory, setDeletingCategory] = useState<CategoryRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm<{
        name: string;
        parent_id: string;
        description: string;
        sort_order: string;
        image_url: string;
        image_file: File | null;
        is_featured: boolean;
        show_in_navbar: boolean;
        is_active: boolean;
    }>({
        name: '',
        parent_id: '',
        description: '',
        sort_order: '0',
        image_url: '',
        image_file: null,
        is_featured: false,
        show_in_navbar: true,
        is_active: true,
    });

    const openCreateModal = () => {
        setModalMode('create');
        setEditingCategory(null);
        clearErrors();
        reset();
        setFormOpen(true);
    };

    const openEditModal = (cat: CategoryRow) => {
        setModalMode('edit');
        setEditingCategory(cat);
        clearErrors();
        setData({
            name: cat.name,
            parent_id: cat.parent_id ? String(cat.parent_id) : '',
            description: cat.description ?? '',
            sort_order: String(cat.sort_order ?? 0),
            image_url: cat.image_url ?? '',
            image_file: null,
            is_featured: Boolean(cat.is_featured),
            show_in_navbar: Boolean(cat.show_in_navbar),
            is_active: Boolean(cat.is_active),
        });
        setFormOpen(true);
    };

    const closeFormModal = () => {
        setFormOpen(false);
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCategory) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));
            post(`/admin/categories/${editingCategory.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            transform((formData) => formData);
            post('/admin/categories', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingCategory) return;
        setDeleteProcessing(true);
        router.delete(`/admin/categories/${deletingCategory.id}`, {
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
            '/admin/categories',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: categories?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/categories');
    };

    const currentPage = categories.current_page ?? 1;
    const perPage = categories.per_page ?? 10;

    return (
        <AdminLayout
            title="Categories"
            subtitle="Manage product categories, hierarchy, images, and visibility"
            headerActions={
                <Button onClick={openCreateModal}>
                    <Plus />
                    Create Category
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
                            placeholder="Search categories by name or slug..."
                            perPage={perPage}
                        />
                        <div className="w-full sm:w-44">
                            <SearchableSelect
                                value={status}
                                onChange={setStatus}
                                placeholder="All Statuses"
                                allowClear
                                options={[
                                    { value: 'active', label: 'Active' },
                                    { value: 'inactive', label: 'Inactive' },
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
                    <table className="w-full min-w-[750px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Category</th>
                                <th className="px-4 py-3">Parent</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3 text-center">Products</th>
                                <th className="px-4 py-3 text-center">Navbar</th>
                                <th className="px-4 py-3 text-center">Featured</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {categories.data.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="py-12 text-center text-slate-400">
                                        <FolderTree size={32} className="mx-auto mb-2 text-slate-300" />
                                        No categories found. Click &quot;Create Category&quot; to add one.
                                    </td>
                                </tr>
                            ) : (
                                categories.data.map((c, idx) => (
                                    <tr key={c.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {c.image_url ? (
                                                    <img
                                                        src={c.image_url}
                                                        alt={c.name}
                                                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                                                        <ImageIcon className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <span className="font-semibold text-slate-900">{c.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-slate-500">{c.parent?.name ?? '-'}</td>
                                        <td className="px-4 py-3 font-mono text-slate-500">{c.slug}</td>
                                        <td className="px-4 py-3 text-center font-mono">{c.products_count}</td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={c.show_in_navbar ? 'success' : 'secondary'}>
                                                {c.show_in_navbar ? 'Yes' : 'No'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={c.is_featured ? 'success' : 'secondary'}>
                                                {c.is_featured ? 'Yes' : 'No'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={c.is_active ? 'success' : 'secondary'}>
                                                {c.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openEditModal(c)}
                                                    title="Edit Category"
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingCategory(c);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Category"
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

                <Pagination pagination={categories} />
            </Card>

            <FormModal
                open={formOpen}
                onOpenChange={(open) => !open && closeFormModal()}
                title={modalMode === 'edit' ? `Edit Category: ${editingCategory?.name ?? ''}` : 'Create Category'}
                maxWidthClass="max-w-lg"
            >
                <form onSubmit={submitForm} className="space-y-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label className="block" required>
                                        Category Name
                                    </Label>
                                    <Input
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                        placeholder="e.g. Smartphones"
                                        error={errors.name}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="block">Parent Category</Label>
                                    <SearchableSelect
                                        value={data.parent_id}
                                        onChange={(val) => setData('parent_id', val)}
                                        placeholder="None (Top Level)"
                                        allowClear
                                        options={parentOptions
                                            .filter((p) => p.id !== editingCategory?.id)
                                            .map((p) => ({ value: String(p.id), label: p.name }))}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="block">Sort Order</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={data.sort_order}
                                        onChange={(e) => setData('sort_order', e.target.value)}
                                    />
                                </div>
                            </div>

                            <MediaPicker
                                label="Category Image"
                                accept="image"
                                urlValue={data.image_url}
                                fileValue={data.image_file}
                                onUrlChange={(url) => setData('image_url', url)}
                                onFileChange={(file) => setData('image_file', file)}
                                error={errors.image_file || errors.image_url}
                            />

                            <div className="space-y-1.5">
                                <Label className="block">Description</Label>
                                <Textarea
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Short description (optional)"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-5 text-sm">
                                <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                    <Checkbox
                                        checked={data.show_in_navbar}
                                        onCheckedChange={(v) => setData('show_in_navbar', Boolean(v))}
                                    />
                                    Show in Navbar
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                    <Checkbox
                                        checked={data.is_featured}
                                        onCheckedChange={(v) => setData('is_featured', Boolean(v))}
                                    />
                                    Featured on Home Page
                                </label>
                                <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                                    <Checkbox
                                        checked={data.is_active}
                                        onCheckedChange={(v) => setData('is_active', Boolean(v))}
                                    />
                                    Active
                                </label>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button type="button" variant="outline" onClick={closeFormModal}>
                                    <X />
                                    Cancel
                                </Button>
                                <Button type="submit" loading={processing}>
                                    {modalMode === 'edit' ? <Check /> : <Plus />}
                                    {modalMode === 'edit' ? 'Save Changes' : 'Create Category'}
                                </Button>
                            </div>
                        </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Category"
                itemName={deletingCategory?.name}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
