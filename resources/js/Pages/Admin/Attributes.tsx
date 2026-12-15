import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, Filter, Pencil, Plus, RotateCcw, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { FormModal } from '@/components/shared/FormModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';

interface AttributeValueRow {
    id: number;
    value: string;
}

interface ProductAttributeRow {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    values: AttributeValueRow[];
}

interface AttributesProps {
    attributes: LaravelPaginator<ProductAttributeRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Attributes({ attributes, filters = {} }: AttributesProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [editingAttr, setEditingAttr] = useState<ProductAttributeRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingAttr, setDeletingAttr] = useState<ProductAttributeRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [newValueInput, setNewValueInput] = useState('');

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm<{
        name: string;
        is_active: boolean;
        values: string[];
    }>({
        name: '',
        is_active: true,
        values: [],
    });

    const openCreateModal = () => {
        setModalMode('create');
        setEditingAttr(null);
        setNewValueInput('');
        clearErrors();
        reset();
        setFormOpen(true);
    };

    const openEditModal = (attr: ProductAttributeRow) => {
        setModalMode('edit');
        setEditingAttr(attr);
        setNewValueInput('');
        clearErrors();
        setData({
            name: attr.name,
            is_active: attr.is_active,
            values: attr.values.map((v) => v.value),
        });
        setFormOpen(true);
    };

    const closeFormModal = () => {
        setFormOpen(false);
    };

    const addValueChip = () => {
        const trimmed = newValueInput.trim();
        if (!trimmed) return;
        if (!data.values.some((v) => v.toLowerCase() === trimmed.toLowerCase())) {
            setData('values', [...data.values, trimmed]);
        }
        setNewValueInput('');
    };

    const removeValueChip = (val: string) => {
        setData(
            'values',
            data.values.filter((v) => v !== val)
        );
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingAttr) {
            put(`/admin/attributes/${editingAttr.id}`, {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            post('/admin/attributes', {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingAttr) return;
        setDeleteProcessing(true);
        router.delete(`/admin/attributes/${deletingAttr.id}`, {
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
            '/admin/attributes',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: attributes?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/attributes');
    };

    const currentPage = attributes.current_page ?? 1;
    const perPage = attributes.per_page ?? 15;

    return (
        <AdminLayout
            title="Product Attributes"
            subtitle="Manage dynamic variant attributes and their allowed values (e.g. Color, Size, Weight)"
            headerActions={
                <Button onClick={openCreateModal}>
                    <Plus />
                    Create Attribute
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
                            placeholder="Search attributes or values..."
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
                                <th className="px-4 py-3">Attribute</th>
                                <th className="px-4 py-3">Values</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {attributes.data.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="py-12 text-center text-slate-400">
                                        <SlidersHorizontal size={32} className="mx-auto mb-2 text-slate-300" />
                                        No attributes created yet. Click &quot;Create Attribute&quot; to add one.
                                    </td>
                                </tr>
                            ) : (
                                attributes.data.map((attr, idx) => (
                                    <tr key={attr.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3 font-semibold text-slate-900">{attr.name}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                {attr.values.map((v) => (
                                                    <Badge key={v.id} variant="outline">
                                                        {v.value}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={attr.is_active ? 'success' : 'secondary'}>
                                                {attr.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openEditModal(attr)}
                                                    title="Edit Attribute"
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingAttr(attr);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Attribute"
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

                <Pagination pagination={attributes} />
            </Card>

            <FormModal
                open={formOpen}
                onOpenChange={(open) => !open && closeFormModal()}
                title={modalMode === 'edit' ? `Edit Attribute: ${editingAttr?.name ?? ''}` : 'Create Attribute'}
            >
                <form onSubmit={submitForm} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label className="block" required>
                                    Attribute Name
                                </Label>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Color, Size, Weight"
                                    error={errors.name}
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label className="block" required>
                                    Attribute Values
                                </Label>
                                <div className="flex items-start gap-2">
                                    <Input
                                        value={newValueInput}
                                        onChange={(e) => setNewValueInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                addValueChip();
                                            }
                                        }}
                                        placeholder="e.g. Red, 10 KG, XL"
                                        error={errors.values}
                                    />
                                    <Button type="button" variant="outline" onClick={addValueChip}>
                                        <Plus />
                                        Add
                                    </Button>
                                </div>

                                {data.values.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {data.values.map((val) => (
                                            <Badge key={val} variant="outline" className="gap-1 pr-1">
                                                <span>{val}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeValueChip(val)}
                                                    className="rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                                                    aria-label={`Remove ${val}`}
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </Badge>
                                        ))}
                                    </div>
                                )}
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
                                <Button type="submit" loading={processing} disabled={data.values.length === 0}>
                                    {modalMode === 'edit' ? <Check /> : <Plus />}
                                    {modalMode === 'edit' ? 'Save Changes' : 'Create Attribute'}
                                </Button>
                            </div>
                        </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Attribute"
                itemName={deletingAttr?.name}
                description="All of its values will also be deleted. This action cannot be undone."
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
