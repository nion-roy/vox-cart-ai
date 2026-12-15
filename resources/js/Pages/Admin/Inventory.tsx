import React, { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import {
    Boxes,
    Calendar,
    Check,
    DollarSign,
    Eye,
    FileText,
    Filter,
    Hash,
    History,
    RotateCcw,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { FormModal } from '@/components/shared/FormModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import { formatPrice } from '@/lib/utils';

interface InventoryRow {
    id: number;
    quantity: number;
    reserved_quantity: number;
    sold_quantity: number;
    low_stock_threshold: number;
    product?: { id: number; name: string; slug: string; sku: string; cost_price: number } | null;
    variant?: { id: number; name: string; sku: string; cost_price: number } | null;
}

interface InventoryProps {
    inventories: LaravelPaginator<InventoryRow>;
    filters?: {
        search?: string;
        stock_status?: string;
        date_from?: string;
        date_to?: string;
        per_page?: number;
    };
}

export default function Inventory({ inventories, filters = {} }: InventoryProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [stockStatus, setStockStatus] = useState(filters.stock_status ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
    const [dateTo, setDateTo] = useState(filters.date_to ?? '');
    const [adjustOpen, setAdjustOpen] = useState(false);
    const [selectedInv, setSelectedInv] = useState<InventoryRow | null>(null);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        type: 'restock',
        direction: 'in',
        quantity: '1',
        unit_cost: '0',
        reason: '',
    });

    const openAdjustModal = (inv: InventoryRow) => {
        setSelectedInv(inv);
        clearErrors();
        setData({
            type: 'restock',
            direction: 'in',
            quantity: '1',
            unit_cost: String(inv.variant?.cost_price ?? inv.product?.cost_price ?? 0),
            reason: '',
        });
        setAdjustOpen(true);
    };

    const submitAdjust = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedInv) return;
        post(`/admin/inventory/${selectedInv.id}/adjust`, {
            preserveScroll: true,
            onSuccess: () => {
                setAdjustOpen(false);
                reset();
            },
        });
    };

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/inventory',
            {
                search: search || undefined,
                stock_status: stockStatus || undefined,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
                per_page: inventories?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStockStatus('');
        setDateFrom('');
        setDateTo('');
        router.get('/admin/inventory');
    };

    const currentPage = inventories.current_page ?? 1;
    const perPage = inventories.per_page ?? 10;

    return (
        <AdminLayout
            title="Stock Management"
            subtitle="Monitor real-time stock levels and perform quick single-item stock adjustments"
            headerActions={
                <Link href="/admin/stock-adjustments">
                    <Button variant="outline">
                        <History />
                        Adjustment History
                    </Button>
                </Link>
            }
        >
            <div className="space-y-6">
                {/* Filter Bar & Stock Levels Table */}
                <Card className="h-fit overflow-hidden p-0">
                    <div className="border-b border-slate-100 bg-white p-4">
                        <form onSubmit={handleFilter} className="space-y-3">
                            <div className="flex w-full flex-col items-stretch gap-3 lg:flex-row lg:items-center">
                                <TableSearch
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search by product name or SKU..."
                                    perPage={perPage}
                                />
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
                                    <div className="lg:w-44">
                                        <SearchableSelect
                                            leftIcon={Boxes}
                                            value={stockStatus}
                                            onChange={setStockStatus}
                                            placeholder="All Stock Levels"
                                            allowClear
                                            options={[
                                                { value: 'in_stock', label: 'In Stock' },
                                                { value: 'low', label: 'Low Stock' },
                                                { value: 'out', label: 'Out of Stock' },
                                            ]}
                                        />
                                    </div>
                                    <div className="lg:w-40">
                                        <Input
                                            leftIcon={Calendar}
                                            type="date"
                                            value={dateFrom}
                                            onChange={(e) => setDateFrom(e.target.value)}
                                            title="From Date"
                                        />
                                    </div>
                                    <div className="lg:w-40">
                                        <Input
                                            leftIcon={Calendar}
                                            type="date"
                                            value={dateTo}
                                            onChange={(e) => setDateTo(e.target.value)}
                                            title="To Date"
                                        />
                                    </div>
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
                            </div>
                        </form>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    <th className="w-12 px-3 py-3 text-center">SL</th>
                                    <th className="px-4 py-3">Product / Variant</th>
                                    <th className="px-4 py-3">SKU</th>
                                    <th className="px-4 py-3 text-center">Available</th>
                                    <th className="px-4 py-3 text-center">Reserved</th>
                                    <th className="px-4 py-3 text-center">Sold</th>
                                    <th className="px-4 py-3 text-center">Alert Limit</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {inventories.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-slate-400">
                                            <Boxes size={32} className="mx-auto mb-2 text-slate-300" />
                                            No stock records found.
                                        </td>
                                    </tr>
                                ) : (
                                    inventories.data.map((inv, idx) => {
                                        const available = Math.max(0, inv.quantity - inv.reserved_quantity);
                                        const isOut = available <= 0;
                                        const isLow = available > 0 && available <= inv.low_stock_threshold;

                                        return (
                                            <tr key={inv.id} className="transition-colors hover:bg-slate-50/80">
                                                <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                    {(currentPage - 1) * perPage + idx + 1}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {inv.product ? (
                                                        <Link
                                                            href={`/admin/products/${inv.product.slug}`}
                                                            className="font-semibold text-slate-900 hover:text-primary hover:underline"
                                                        >
                                                            {inv.product.name}
                                                        </Link>
                                                    ) : (
                                                        <span className="font-semibold text-slate-900">-</span>
                                                    )}
                                                    {inv.variant && (
                                                        <span className="mt-0.5 block text-[11px] text-slate-500">
                                                            {inv.variant.name}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 font-mono text-slate-500">
                                                    {inv.variant?.sku ?? inv.product?.sku ?? '-'}
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <Badge
                                                        variant={isOut ? 'destructive' : isLow ? 'warning' : 'success'}
                                                    >
                                                        {available}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono">
                                                    {inv.reserved_quantity}
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono">{inv.sold_quantity}</td>
                                                <td className="px-4 py-3 text-center font-mono">
                                                    {inv.low_stock_threshold}
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {inv.product && (
                                                            <Link href={`/admin/products/${inv.product.slug}`}>
                                                                <Button
                                                                    type="button"
                                                                    size="icon"
                                                                    variant="outline"
                                                                    title="Product Details & P&L"
                                                                >
                                                                    <Eye />
                                                                </Button>
                                                            </Link>
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="outline"
                                                            title="Quick Adjust Stock"
                                                            onClick={() => openAdjustModal(inv)}
                                                        >
                                                            <SlidersHorizontal />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination pagination={inventories} />
                </Card>
            </div>

            {/* Quick Single Item Adjust Modal */}
            <FormModal
                open={adjustOpen}
                onOpenChange={setAdjustOpen}
                title={`Adjust Stock: ${selectedInv?.product?.name ?? ''}${selectedInv?.variant ? ` (${selectedInv.variant.name})` : ''}`}
            >
                <form onSubmit={submitAdjust} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <Label className="block">Movement Type</Label>
                            <SearchableSelect
                                value={data.type}
                                onChange={(val) => setData('type', val || 'restock')}
                                options={[
                                    { value: 'restock', label: 'Restock (+)' },
                                    { value: 'adjustment', label: 'Adjustment (+/-)' },
                                    { value: 'damage', label: 'Damage Loss (-)' },
                                    { value: 'loss', label: 'Missing / Loss (-)' },
                                    { value: 'return', label: 'Customer Return (+)' },
                                ]}
                            />
                        </div>
                        {data.type === 'adjustment' ? (
                            <div className="space-y-1.5">
                                <Label className="block">Direction</Label>
                                <SearchableSelect
                                    value={data.direction}
                                    onChange={(val) => setData('direction', val || 'in')}
                                    options={[
                                        { value: 'in', label: 'Add (+)' },
                                        { value: 'out', label: 'Deduct (-)' },
                                    ]}
                                />
                            </div>
                        ) : (
                            <div className="space-y-1.5">
                                <Label className="block">Unit Cost</Label>
                                <Input
                                    leftIcon={DollarSign}
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={data.unit_cost}
                                    onChange={(e) => setData('unit_cost', e.target.value)}
                                />
                            </div>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label required>Quantity</Label>
                            <div className="flex items-center gap-1">
                                {[5, 10, 25, 50].map((preset) => (
                                    <Button
                                        key={preset}
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setData('quantity', String(preset))}
                                    >
                                        {preset}
                                    </Button>
                                ))}
                            </div>
                        </div>
                        <Input
                            leftIcon={Hash}
                            type="number"
                            min="1"
                            value={data.quantity}
                            onChange={(e) => setData('quantity', e.target.value)}
                            error={errors.quantity}
                            required
                        />
                    </div>

                    {data.type === 'adjustment' && (
                        <div className="space-y-1.5">
                            <Label className="block">Unit Cost</Label>
                            <Input
                                leftIcon={DollarSign}
                                type="number"
                                step="0.01"
                                min="0"
                                value={data.unit_cost}
                                onChange={(e) => setData('unit_cost', e.target.value)}
                            />
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label className="block" required>
                            Reason / Note
                        </Label>
                        <Input
                            leftIcon={FileText}
                            value={data.reason}
                            onChange={(e) => setData('reason', e.target.value)}
                            placeholder="e.g. New supplier batch / Damaged in transit"
                            error={errors.reason}
                            required
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
                            <X />
                            Cancel
                        </Button>
                        <Button type="submit" loading={processing}>
                            <Check />
                            Apply Adjustment
                        </Button>
                    </div>
                </form>
            </FormModal>
        </AdminLayout>
    );
}
