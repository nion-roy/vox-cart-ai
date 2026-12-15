import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, Filter, Pencil, Plus, RotateCcw, Ticket, Trash2, X } from 'lucide-react';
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

interface CouponRow {
    id: number;
    code: string;
    name: string;
    type: 'fixed' | 'percentage';
    value: number;
    min_order_amount: number;
    used_count: number;
    usage_limit: number | null;
    starts_at: string | null;
    expires_at: string | null;
    is_active: boolean;
}

interface CouponsProps {
    coupons: LaravelPaginator<CouponRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Coupons({ coupons, filters = {} }: CouponsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [formOpen, setFormOpen] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
    const [editingCoupon, setEditingCoupon] = useState<CouponRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingCoupon, setDeletingCoupon] = useState<CouponRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm<{
        code: string;
        name: string;
        type: 'fixed' | 'percentage';
        value: string;
        min_order_amount: string;
        usage_limit: string;
        starts_at: string;
        expires_at: string;
        is_active: boolean;
    }>({
        code: '',
        name: '',
        type: 'percentage',
        value: '10',
        min_order_amount: '500',
        usage_limit: '',
        starts_at: '',
        expires_at: '',
        is_active: true,
    });

    const openCreateModal = () => {
        setModalMode('create');
        setEditingCoupon(null);
        clearErrors();
        reset();
        setFormOpen(true);
    };

    const openEditModal = (coupon: CouponRow) => {
        setModalMode('edit');
        setEditingCoupon(coupon);
        clearErrors();
        setData({
            code: coupon.code,
            name: coupon.name,
            type: coupon.type,
            value: String(coupon.value),
            min_order_amount: String(coupon.min_order_amount ?? 0),
            usage_limit: coupon.usage_limit ? String(coupon.usage_limit) : '',
            starts_at: coupon.starts_at ? coupon.starts_at.slice(0, 10) : '',
            expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
            is_active: Boolean(coupon.is_active),
        });
        setFormOpen(true);
    };

    const closeFormModal = () => setFormOpen(false);

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingCoupon) {
            put(`/admin/coupons/${editingCoupon.id}`, {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            post('/admin/coupons', {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const confirmDelete = () => {
        if (!deletingCoupon) return;
        setDeleteProcessing(true);
        router.delete(`/admin/coupons/${deletingCoupon.id}`, {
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
            '/admin/coupons',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: coupons?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/coupons');
    };

    const currentPage = coupons.current_page ?? 1;
    const perPage = coupons.per_page ?? 10;

    return (
        <AdminLayout
            title="Coupons"
            subtitle="Manage discount codes, usage limits, and active promotions"
            headerActions={
                <Button onClick={openCreateModal}>
                    <Plus />
                    Create Coupon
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
                            placeholder="Search coupons by code or name..."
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
                                <th className="px-4 py-3">Code</th>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Discount</th>
                                <th className="px-4 py-3 text-right">Min Order</th>
                                <th className="px-4 py-3 text-center">Used</th>
                                <th className="px-4 py-3">Start Date</th>
                                <th className="px-4 py-3">Expire Date</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {coupons.data.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="py-12 text-center text-slate-400">
                                        <Ticket size={32} className="mx-auto mb-2 text-slate-300" />
                                        No coupons found. Click &quot;Create Coupon&quot; to add one.
                                    </td>
                                </tr>
                            ) : (
                                coupons.data.map((c, idx) => (
                                    <tr key={c.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3 font-mono font-semibold text-slate-900">{c.code}</td>
                                        <td className="px-4 py-3 font-medium text-slate-700">{c.name}</td>
                                        <td className="px-4 py-3 font-semibold text-slate-900">
                                            {c.type === 'percentage' ? `${c.value}%` : formatPrice(c.value)}
                                        </td>
                                        <td className="px-4 py-3 text-right text-slate-600">
                                            {formatPrice(c.min_order_amount)}
                                        </td>
                                        <td className="px-4 py-3 text-center font-mono">
                                            {c.used_count} / {c.usage_limit ?? '∞'}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500">
                                            {c.starts_at ? c.starts_at.slice(0, 10) : '-'}
                                        </td>
                                        <td className="px-4 py-3 text-slate-500">
                                            {c.expires_at ? c.expires_at.slice(0, 10) : '-'}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            {(() => {
                                                const isExpired = Boolean(c.expires_at && new Date(c.expires_at) < new Date());
                                                if (!c.is_active) {
                                                    return <Badge variant="secondary">Inactive</Badge>;
                                                }
                                                if (isExpired) {
                                                    return <Badge variant="destructive">Expired</Badge>;
                                                }
                                                return <Badge variant="success">Active</Badge>;
                                            })()}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openEditModal(c)}
                                                    title="Edit Coupon"
                                                >
                                                    <Pencil />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingCoupon(c);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Coupon"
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

                <Pagination pagination={coupons} />
            </Card>

            <FormModal
                open={formOpen}
                onOpenChange={(open) => !open && closeFormModal()}
                title={modalMode === 'edit' ? `Edit Coupon: ${editingCoupon?.code ?? ''}` : 'Create Coupon'}
                maxWidthClass="max-w-lg"
            >
                <form onSubmit={submitForm} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label className="block" required>
                                Coupon Code
                            </Label>
                            <Input
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value.toUpperCase())}
                                placeholder="e.g. SAVE15"
                                error={errors.code}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block" required>
                                Display Name
                            </Label>
                            <Input
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. Eid Offer"
                                error={errors.name}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block" required>
                                Discount Type
                            </Label>
                            <SearchableSelect
                                value={data.type}
                                onChange={(val) => setData('type', (val as 'fixed' | 'percentage') || 'percentage')}
                                options={[
                                    { value: 'percentage', label: 'Percentage (%)' },
                                    { value: 'fixed', label: 'Fixed Amount (৳)' },
                                ]}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block" required>
                                Discount Value
                            </Label>
                            <Input
                                type="number"
                                min="1"
                                step="0.01"
                                value={data.value}
                                onChange={(e) => setData('value', e.target.value)}
                                error={errors.value}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Min Order Amount (৳)</Label>
                            <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={data.min_order_amount}
                                onChange={(e) => setData('min_order_amount', e.target.value)}
                                error={errors.min_order_amount}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Usage Limit</Label>
                            <Input
                                type="number"
                                min="1"
                                value={data.usage_limit}
                                onChange={(e) => setData('usage_limit', e.target.value)}
                                placeholder="Unlimited"
                                error={errors.usage_limit}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Start Date</Label>
                            <Input
                                type="date"
                                value={data.starts_at}
                                onChange={(e) => setData('starts_at', e.target.value)}
                                error={errors.starts_at}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="block">Expire Date</Label>
                            <Input
                                type="date"
                                value={data.expires_at}
                                onChange={(e) => setData('expires_at', e.target.value)}
                                error={errors.expires_at}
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
                            {modalMode === 'edit' ? 'Save Changes' : 'Create Coupon'}
                        </Button>
                    </div>
                </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Coupon"
                itemName={deletingCoupon?.code}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
