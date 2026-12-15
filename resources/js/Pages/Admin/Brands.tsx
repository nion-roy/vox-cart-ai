import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, Filter, Image as ImageIcon, Pencil, Plus, RotateCcw, Tag, Trash2, X } from 'lucide-react';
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

interface BrandRow {
    id: number;
    name: string;
    slug: string;
    logo_url: string | null;
    description: string | null;
    is_active: boolean;
    products_count: number;
}

interface BrandsProps {
    brands: LaravelPaginator<BrandRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Brands({ brands, filters = {} }: BrandsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [editingBrand, setEditingBrand] = useState<BrandRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingBrand, setDeletingBrand] = useState<BrandRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm<{
        name: string;
        description: string;
        logo_url: string;
        logo_file: File | null;
        is_active: boolean;
    }>({
        name: '',
        description: '',
        logo_url: '',
        logo_file: null,
        is_active: true,
    });

    const openCreateModal = () => {
        setModalMode('create');
        setEditingBrand(null);
        clearErrors();
        reset();
        setFormOpen(true);
    };

    const openEditModal = (brand: BrandRow) => {
        setModalMode('edit');
        setEditingBrand(brand);
        clearErrors();
        setData({
            name: brand.name,
            description: brand.description ?? '',
            logo_url: brand.logo_url ?? '',
            logo_file: null,
            is_active: Boolean(brand.is_active),
        });
        setFormOpen(true);
    };

    const closeFormModal = () => {
        setFormOpen(false);
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingBrand) {
            transform((formData) => ({
                ...formData,
                _method: 'put',
            }));
            post(`/admin/brands/${editingBrand.id}`, {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            transform((formData) => formData);
            post('/admin/brands', {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingBrand) return;
        setDeleteProcessing(true);
        router.delete(`/admin/brands/${deletingBrand.id}`, {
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
            '/admin/brands',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: brands?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/brands');
    };

    const currentPage = brands.current_page ?? 1;
    const perPage = brands.per_page ?? 10;

    return (
        <AdminLayout
            title="Brands"
            subtitle="Manage product brands, logos, and visibility"
            headerActions={
                <Button onClick={openCreateModal}>
                    <Plus />
                    Create Brand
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
                            placeholder="Search brands by name or slug..."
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
                    <table className="w-full min-w-[650px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Brand</th>
                                <th className="px-4 py-3">Slug</th>
                                <th className="px-4 py-3 text-center">Products</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {brands.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-slate-400">
                                        <Tag size={32} className="mx-auto mb-2 text-slate-300" />
                                        No brands found. Click &quot;Create Brand&quot; to add one.
                                    </td>
                                </tr>
                            ) : (
                                brands.data.map((b, idx) => (
                                    <tr key={b.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                {b.logo_url ? (
                                                    <img
                                                        src={b.logo_url}
                                                        alt={b.name}
                                                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                                                        <ImageIcon className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <span className="font-semibold text-slate-900">{b.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-slate-500">{b.slug}</td>
                                        <td className="px-4 py-3 text-center font-mono">{b.products_count}</td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={b.is_active ? 'success' : 'secondary'}>
                                                {b.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openEditModal(b)}
                                                    title="Edit Brand"
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingBrand(b);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Brand"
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

                <Pagination pagination={brands} />
            </Card>

            <FormModal
                open={formOpen}
                onOpenChange={(open) => !open && closeFormModal()}
                title={modalMode === 'edit' ? `Edit Brand: ${editingBrand?.name ?? ''}` : 'Create Brand'}
            >
                <form onSubmit={submitForm} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label className="block" required>
                                    Brand Name
                                </Label>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Samsung"
                                    error={errors.name}
                                    required
                                />
                            </div>

                            <MediaPicker
                                label="Brand Logo / Image"
                                accept="image"
                                urlValue={data.logo_url}
                                fileValue={data.logo_file}
                                onUrlChange={(url) => setData('logo_url', url)}
                                onFileChange={(file) => setData('logo_file', file)}
                                error={errors.logo_file || errors.logo_url}
                            />

                            <div className="space-y-1.5">
                                <Label className="block">Description</Label>
                                <Textarea
                                    rows={3}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Description (optional)"
                                />
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                                <Checkbox
                                    checked={data.is_active}
                                    onCheckedChange={(v) => setData('is_active', Boolean(v))}
                                />
                                Active
                            </label>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button type="button" variant="outline" onClick={closeFormModal}>
                                    <X />
                                    Cancel
                                </Button>
                                <Button type="submit" loading={processing}>
                                    {modalMode === 'edit' ? <Check /> : <Plus />}
                                    {modalMode === 'edit' ? 'Save Changes' : 'Create Brand'}
                                </Button>
                            </div>
                        </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Brand"
                itemName={deletingBrand?.name}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
