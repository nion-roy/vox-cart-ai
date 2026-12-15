import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, Filter, Pencil, Plus, RotateCcw, Trash2, Truck, X } from 'lucide-react';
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
import { formatPrice } from '@/lib/utils';

interface ShippingMethodRow {
    id: number;
    shipping_zone_id: number | null;
    name: string;
    code: string;
    charge: number;
    estimated_days: string | null;
    is_active: boolean;
    zone?: { id: number; name: string } | null;
}

interface ShippingProps {
    methods: LaravelPaginator<ShippingMethodRow>;
    zones: Array<{ id: number; name: string }>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Shipping({ methods, zones = [], filters = {} }: ShippingProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [editingMethod, setEditingMethod] = useState<ShippingMethodRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingMethod, setDeletingMethod] = useState<ShippingMethodRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm<{
        shipping_zone_id: string;
        name: string;
        code: string;
        charge: string;
        estimated_days: string;
        is_active: boolean;
    }>({
        shipping_zone_id: '',
        name: '',
        code: '',
        charge: '60',
        estimated_days: '2-3 business days',
        is_active: true,
    });

    const openCreateModal = () => {
        setModalMode('create');
        setEditingMethod(null);
        clearErrors();
        reset();
        setFormOpen(true);
    };

    const openEditModal = (method: ShippingMethodRow) => {
        setModalMode('edit');
        setEditingMethod(method);
        clearErrors();
        setData({
            shipping_zone_id: method.shipping_zone_id ? String(method.shipping_zone_id) : '',
            name: method.name,
            code: method.code,
            charge: String(method.charge ?? 0),
            estimated_days: method.estimated_days ?? '',
            is_active: Boolean(method.is_active),
        });
        setFormOpen(true);
    };

    const closeFormModal = () => setFormOpen(false);

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingMethod) {
            put(`/admin/shipping/${editingMethod.id}`, {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            post('/admin/shipping', {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingMethod) return;
        setDeleteProcessing(true);
        router.delete(`/admin/shipping/${deletingMethod.id}`, {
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
            '/admin/shipping',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: methods?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/shipping');
    };

    const currentPage = methods.current_page ?? 1;
    const perPage = methods.per_page ?? 10;

    return (
        <AdminLayout
            title="Shipping Methods"
            subtitle="Manage delivery methods, shipping charges, zones, and status"
            headerActions={
                <Button onClick={openCreateModal}>
                    <Plus />
                    Create Shipping Method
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
                            placeholder="Search shipping methods by name or code..."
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
                                <th className="px-4 py-3">Method</th>
                                <th className="px-4 py-3">Code</th>
                                <th className="px-4 py-3">Zone</th>
                                <th className="px-4 py-3 text-right">Charge</th>
                                <th className="px-4 py-3">ETA</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {methods.data.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-slate-400">
                                        <Truck size={32} className="mx-auto mb-2 text-slate-300" />
                                        No shipping methods found. Click &quot;Create Shipping Method&quot; to add one.
                                    </td>
                                </tr>
                            ) : (
                                methods.data.map((m, idx) => (
                                    <tr key={m.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3 font-semibold text-slate-900">{m.name}</td>
                                        <td className="px-4 py-3 font-mono text-slate-500">{m.code}</td>
                                        <td className="px-4 py-3 text-slate-500">{m.zone?.name ?? '-'}</td>
                                        <td className="px-4 py-3 text-right font-semibold text-slate-900">
                                            {formatPrice(m.charge)}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500">{m.estimated_days ?? '-'}</td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={m.is_active ? 'success' : 'secondary'}>
                                                {m.is_active ? 'Active' : 'Inactive'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openEditModal(m)}
                                                    title="Edit Shipping Method"
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingMethod(m);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Shipping Method"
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

                <Pagination pagination={methods} />
            </Card>

            <FormModal
                open={formOpen}
                onOpenChange={(open) => !open && closeFormModal()}
                title={modalMode === 'edit' ? `Edit Method: ${editingMethod?.name ?? ''}` : 'Create Shipping Method'}
                maxWidthClass="max-w-lg"
            >
                <form onSubmit={submitForm} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                            <Label className="block" required>
                                Method Name
                            </Label>
                            <Input
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. Inside Dhaka Express"
                                error={errors.name}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block" required>
                                Code
                            </Label>
                            <Input
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value)}
                                placeholder="e.g. inside_dhaka"
                                error={errors.code}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block" required>
                                Charge (৳)
                            </Label>
                            <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={data.charge}
                                onChange={(e) => setData('charge', e.target.value)}
                                error={errors.charge}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Shipping Zone</Label>
                            <SearchableSelect
                                value={data.shipping_zone_id}
                                onChange={(val) => setData('shipping_zone_id', val)}
                                placeholder="All Zones"
                                allowClear
                                options={zones.map((z) => ({ value: String(z.id), label: z.name }))}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Estimated Delivery</Label>
                            <Input
                                value={data.estimated_days}
                                onChange={(e) => setData('estimated_days', e.target.value)}
                                placeholder="e.g. 1-2 business days"
                                error={errors.estimated_days}
                            />
                        </div>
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
                            {modalMode === 'edit' ? 'Save Changes' : 'Create Method'}
                        </Button>
                    </div>
                </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Shipping Method"
                itemName={deletingMethod?.name}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
