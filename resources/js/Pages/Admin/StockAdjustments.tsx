import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { FormModal } from '@/components/shared/FormModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import {
    Calendar,
    Eye,
    Filter,
    Plus,
    Printer,
    RotateCcw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';

interface MovementItem {
    id: number;
    type: string;
    quantity_delta: number;
    quantity_after: number;
    unit_cost: number | null;
    total_cost: number | null;
    inventory?: {
        id: number;
        product?: {
            id: number;
            name: string;
            slug: string;
            sku: string;
        } | null;
        variant?: {
            id: number;
            name: string;
            sku: string;
        } | null;
    } | null;
}

interface AdjustmentBatchRow {
    id: number;
    reference_number: string;
    type: string;
    direction: string;
    reason: string;
    total_items: number;
    total_quantity: number;
    total_cost: number;
    adjusted_at: string;
    user?: {
        id: number;
        name: string;
    } | null;
    movements: MovementItem[];
}

interface Props {
    batches: LaravelPaginator<AdjustmentBatchRow>;
    filters: {
        search?: string;
        type?: string;
        date_from?: string;
        date_to?: string;
        per_page?: string | number;
    };
}

const TYPE_OPTIONS = [
    { value: '', label: 'All Types' },
    { value: 'restock', label: 'Restock (+)' },
    { value: 'adjustment', label: 'Manual Adjustment' },
    { value: 'damage', label: 'Damaged (-)' },
    { value: 'loss', label: 'Loss / Expired (-)' },
    { value: 'return', label: 'Customer Return (+)' },
];

const PER_PAGE_OPTIONS = [
    { value: '10', label: '10' },
    { value: '25', label: '25' },
    { value: '50', label: '50' },
    { value: '100', label: '100' },
];

const TYPE_LABELS: Record<string, string> = {
    restock: 'Restock',
    adjustment: 'Adjustment',
    damage: 'Damaged',
    loss: 'Loss / Expired',
    return: 'Customer Return',
};

export default function StockAdjustments({ batches, filters }: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [type, setType] = useState(filters.type ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
    const [dateTo, setDateTo] = useState(filters.date_to ?? '');
    const [perPage, setPerPage] = useState(String(filters.per_page ?? 10));

    const [selectedBatch, setSelectedBatch] = useState<AdjustmentBatchRow | null>(null);
    const [detailsOpen, setDetailsOpen] = useState(false);

    const applyFilters = (overrides: Record<string, string> = {}) => {
        const params: Record<string, string> = {
            search: overrides.search ?? search,
            type: overrides.type ?? type,
            date_from: overrides.date_from ?? dateFrom,
            date_to: overrides.date_to ?? dateTo,
            per_page: overrides.per_page ?? perPage,
        };

        Object.keys(params).forEach((key) => {
            if (!params[key]) delete params[key];
        });

        router.get('/admin/stock-adjustments', params, {
            preserveState: true,
            replace: true,
        });
    };

    const handleFilterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const handleReset = () => {
        setSearch('');
        setType('');
        setDateFrom('');
        setDateTo('');
        setPerPage('10');
        router.get('/admin/stock-adjustments', {}, { preserveState: true, replace: true });
    };

    const openDetails = (batch: AdjustmentBatchRow) => {
        setSelectedBatch(batch);
        setDetailsOpen(true);
    };

    const formatDate = (value: string) => {
        if (!value) return '-';
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return value;
        return date.toLocaleString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <AdminLayout
            title="Stock Adjustment History"
            subtitle="View date-wise stock adjustment batches, inspect adjusted products/variants, and print A4 invoices"
            headerActions={
                <Link href="/admin/stock-adjustments/create">
                    <Button>
                        <Plus />
                        New Adjustment
                    </Button>
                </Link>
            }
        >
            <Head title="Stock Adjustment History" />

            <Card className="p-5 space-y-5">
                {/* Filter Bar */}
                <form
                    onSubmit={handleFilterSubmit}
                    className="flex flex-wrap items-center gap-3"
                >
                    <div className="w-24">
                        <SearchableSelect
                            value={perPage}
                            onChange={(val) => {
                                setPerPage(val);
                                applyFilters({ per_page: val });
                            }}
                            options={PER_PAGE_OPTIONS}
                            placeholder="10"
                        />
                    </div>

                    <div className="min-w-[220px] flex-1">
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by reference, reason, or product..."
                            leftIcon={Search}
                        />
                    </div>

                    <div className="w-48">
                        <SearchableSelect
                            leftIcon={SlidersHorizontal}
                            value={type}
                            onChange={(val) => setType(val)}
                            options={TYPE_OPTIONS}
                            placeholder="All Types"
                        />
                    </div>

                    <div className="w-40">
                        <Input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            leftIcon={Calendar}
                            title="From Date"
                        />
                    </div>

                    <div className="w-40">
                        <Input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            leftIcon={Calendar}
                            title="To Date"
                        />
                    </div>

                    <Button type="submit">
                        <Filter />
                        Filter
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleReset}
                    >
                        <RotateCcw />
                        Reset
                    </Button>
                </form>

                {/* History Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                                <th className="py-3 pr-4">Reference</th>
                                <th className="py-3 px-3">Date & Time</th>
                                <th className="py-3 px-3">Type</th>
                                <th className="py-3 px-3">Items / Qty</th>
                                <th className="py-3 px-3 text-right">Total Cost</th>
                                <th className="py-3 px-3">Reason</th>
                                <th className="py-3 px-3">By</th>
                                <th className="py-3 pl-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {batches.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={8}
                                        className="py-10 text-center text-muted-foreground"
                                    >
                                        No stock adjustments found. Click &ldquo;New Adjustment&rdquo; to create one.
                                    </td>
                                </tr>
                            ) : (
                                batches.data.map((batch) => {
                                    const isOut = batch.direction === 'out';
                                    return (
                                        <tr key={batch.id} className="hover:bg-muted/30">
                                            <td className="py-3 pr-4 font-mono text-xs font-semibold text-foreground">
                                                {batch.reference_number}
                                            </td>
                                            <td className="py-3 px-3 text-xs text-muted-foreground whitespace-nowrap">
                                                {formatDate(batch.adjusted_at)}
                                            </td>
                                            <td className="py-3 px-3">
                                                <Badge variant={isOut ? 'destructive' : 'default'}>
                                                    {TYPE_LABELS[batch.type] ?? batch.type}
                                                </Badge>
                                            </td>
                                            <td className="py-3 px-3 whitespace-nowrap">
                                                <span className="font-medium text-foreground">
                                                    {batch.total_items}
                                                </span>{' '}
                                                <span className="text-xs text-muted-foreground">
                                                    ({isOut ? '-' : '+'}
                                                    {batch.total_quantity} qty)
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-right font-medium whitespace-nowrap">
                                                ৳{Number(batch.total_cost || 0).toLocaleString()}
                                            </td>
                                            <td className="py-3 px-3 max-w-[220px] truncate text-xs text-muted-foreground">
                                                {batch.reason}
                                            </td>
                                            <td className="py-3 px-3 text-xs text-muted-foreground whitespace-nowrap">
                                                {batch.user?.name ?? 'System'}
                                            </td>
                                            <td className="py-3 pl-3 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => openDetails(batch)}
                                                    >
                                                        <Eye />
                                                        Details
                                                    </Button>
                                                    <Link
                                                        href={`/admin/stock-adjustments/${batch.reference_number}/invoice`}
                                                    >
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                        >
                                                            <Printer />
                                                            Print A4
                                                        </Button>
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={batches} />
            </Card>

            {/* Batch Details Modal */}
            <FormModal
                open={detailsOpen}
                onOpenChange={(open) => {
                    setDetailsOpen(open);
                    if (!open) setSelectedBatch(null);
                }}
                title={
                    selectedBatch
                        ? `Adjustment Details — ${selectedBatch.reference_number}`
                        : 'Adjustment Details'
                }
                maxWidthClass="sm:max-w-3xl"
            >
                {selectedBatch && (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-lg border bg-muted/30 p-3 text-xs">
                            <div>
                                <div className="text-muted-foreground">Date</div>
                                <div className="font-medium text-foreground">
                                    {formatDate(selectedBatch.adjusted_at)}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Type</div>
                                <div className="font-medium text-foreground">
                                    {TYPE_LABELS[selectedBatch.type] ?? selectedBatch.type}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Adjusted By</div>
                                <div className="font-medium text-foreground">
                                    {selectedBatch.user?.name ?? 'System'}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Total Cost</div>
                                <div className="font-semibold text-foreground">
                                    ৳{Number(selectedBatch.total_cost || 0).toLocaleString()}
                                </div>
                            </div>
                            <div className="col-span-2 sm:col-span-4">
                                <div className="text-muted-foreground">Reason</div>
                                <div className="font-medium text-foreground">
                                    {selectedBatch.reason}
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/40 text-left text-xs uppercase text-muted-foreground">
                                        <th className="py-2.5 px-3">Product / Variant</th>
                                        <th className="py-2.5 px-3 text-center">Qty Change</th>
                                        <th className="py-2.5 px-3 text-center">Stock After</th>
                                        <th className="py-2.5 px-3 text-right">Unit Cost</th>
                                        <th className="py-2.5 px-3 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {selectedBatch.movements.map((m) => (
                                        <tr key={m.id}>
                                            <td className="py-2.5 px-3">
                                                <div className="font-medium text-foreground">
                                                    {m.inventory?.product?.name ?? 'Product'}
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span>
                                                        SKU:{' '}
                                                        {m.inventory?.variant?.sku ??
                                                            m.inventory?.product?.sku ??
                                                            '-'}
                                                    </span>
                                                    {m.inventory?.variant?.name && (
                                                        <Badge variant="outline" className="text-[11px]">
                                                            {m.inventory.variant.name}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-3 text-center">
                                                <Badge
                                                    variant={
                                                        m.quantity_delta < 0 ? 'destructive' : 'default'
                                                    }
                                                >
                                                    {m.quantity_delta > 0
                                                        ? `+${m.quantity_delta}`
                                                        : m.quantity_delta}
                                                </Badge>
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-medium">
                                                {m.quantity_after}
                                            </td>
                                            <td className="py-2.5 px-3 text-right">
                                                ৳{Number(m.unit_cost || 0).toLocaleString()}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-medium">
                                                ৳{Number(m.total_cost || 0).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDetailsOpen(false)}
                            >
                                <X />
                                Close
                            </Button>
                            <Link
                                href={`/admin/stock-adjustments/${selectedBatch.reference_number}/invoice`}
                            >
                                <Button type="button">
                                    <Printer />
                                    Print A4 Invoice
                                </Button>
                            </Link>
                        </div>
                    </div>
                )}
            </FormModal>
        </AdminLayout>
    );
}
