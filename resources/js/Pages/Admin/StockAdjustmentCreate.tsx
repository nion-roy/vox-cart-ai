import React, { useEffect, useMemo, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import axios from 'axios';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { SearchableSelect } from '@/components/ui/searchable-select';
import {
    ArrowLeft,
    CheckCircle2,
    Loader2,
    Package,
    PackageCheck,
    Search,
    SlidersHorizontal,
    Trash2,
} from 'lucide-react';

interface SearchStockItem {
    id: number;
    product_name: string;
    variant_name: string | null;
    sku: string;
    image_url: string | null;
    cost_price: number;
    available: number;
}

interface SelectedItem extends SearchStockItem {
    quantity: number;
    unit_cost: number;
}

const ADJUSTMENT_TYPES = [
    { value: 'restock', label: 'Restock (+ Add Stock)' },
    { value: 'adjustment', label: 'Manual Adjustment (+/-)' },
    { value: 'damage', label: 'Damaged (- Deduct Stock)' },
    { value: 'loss', label: 'Loss / Expired (- Deduct Stock)' },
    { value: 'return', label: 'Customer Return (+ Add Stock)' },
];

const DIRECTION_OPTIONS = [
    { value: 'in', label: 'Inbound (+ Add Stock)' },
    { value: 'out', label: 'Outbound (- Deduct Stock)' },
];

export default function StockAdjustmentCreate() {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchStockItem[]>([]);
    const [searching, setSearching] = useState(false);
    const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);

    const { data, setData, post, processing, errors, transform } = useForm({
        type: 'restock',
        direction: 'in',
        reason: '',
        items: [] as Array<{
            inventory_id: number;
            quantity: number;
            unit_cost: number;
        }>,
    });

    const isOutbound =
        data.type === 'damage' ||
        data.type === 'loss' ||
        (data.type === 'adjustment' && data.direction === 'out');

    useEffect(() => {
        const trimmed = searchQuery.trim();
        if (!trimmed) {
            setSearchResults([]);
            setSearching(false);
            return;
        }

        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const response = await axios.get('/admin/stock-adjustments/search', {
                    params: { q: trimmed },
                });
                const items = Array.isArray(response.data)
                    ? response.data
                    : (response.data?.items ?? []);
                setSearchResults(items);
            } catch {
                setSearchResults([]);
            } finally {
                setSearching(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const selectedIds = useMemo(
        () => new Set(selectedItems.map((item) => item.id)),
        [selectedItems]
    );

    const toggleSelectItem = (item: SearchStockItem) => {
        if (selectedIds.has(item.id)) {
            setSelectedItems((prev) => prev.filter((i) => i.id !== item.id));
        } else {
            setSelectedItems((prev) => [
                ...prev,
                {
                    ...item,
                    quantity: 1,
                    unit_cost: Number(item.cost_price || 0),
                },
            ]);
        }
    };

    const removeItem = (inventoryId: number) => {
        setSelectedItems((prev) => prev.filter((item) => item.id !== inventoryId));
    };

    const updateItemField = (
        inventoryId: number,
        field: 'quantity' | 'unit_cost',
        value: number
    ) => {
        setSelectedItems((prev) =>
            prev.map((item) => {
                if (item.id !== inventoryId) return item;
                if (field === 'quantity') {
                    return { ...item, quantity: Math.max(1, Math.floor(value || 1)) };
                }
                return { ...item, unit_cost: Math.max(0, value || 0) };
            })
        );
    };

    const totals = useMemo(() => {
        return selectedItems.reduce(
            (acc, item) => {
                const qty = Number(item.quantity || 0);
                const cost = Number(item.unit_cost || 0);
                acc.totalQty += qty;
                acc.totalValue += qty * cost;
                return acc;
            },
            { totalQty: 0, totalValue: 0 }
        );
    }, [selectedItems]);

    const handleTypeChange = (val: string) => {
        setData((prev) => ({
            ...prev,
            type: val,
            direction: val === 'damage' || val === 'loss' ? 'out' : val === 'adjustment' ? prev.direction : 'in',
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedItems.length === 0) return;

        transform((current) => ({
            ...current,
            items: selectedItems.map((item) => ({
                inventory_id: item.id,
                quantity: item.quantity,
                unit_cost: item.unit_cost,
            })),
        }));

        post('/admin/stock-adjustments');
    };

    return (
        <AdminLayout
            title="New Stock Adjustment"
            subtitle="Search products or variants, click to select, adjust quantities, and generate an A4 invoice"
            headerActions={
                <Link href="/admin/stock-adjustments">
                    <Button variant="outline">
                        <ArrowLeft />
                        Back to History
                    </Button>
                </Link>
            }
        >
            <Head title="New Stock Adjustment" />

            <form onSubmit={handleSubmit}>
                <Card className="p-5 space-y-6">
                    {/* Adjustment Type, Direction & Reason */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between border-b pb-3">
                            <div>
                                <h2 className="text-base font-semibold text-foreground">
                                    Stock Adjustment Details
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Select adjustment type, enter a reason, find products/variants, and confirm quantities.
                                </p>
                            </div>
                            <Badge variant={isOutbound ? 'destructive' : 'default'}>
                                {isOutbound ? 'Outbound (-)' : 'Inbound (+)'}
                            </Badge>
                        </div>

                        <div className={`grid grid-cols-1 gap-4 ${data.type === 'adjustment' ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-foreground">
                                    Adjustment Type <span className="text-destructive">*</span>
                                </label>
                                <SearchableSelect
                                    leftIcon={SlidersHorizontal}
                                    value={data.type}
                                    onChange={handleTypeChange}
                                    options={ADJUSTMENT_TYPES}
                                    placeholder="Select adjustment type..."
                                />
                                {errors.type && (
                                    <p className="text-xs text-destructive">{errors.type}</p>
                                )}
                            </div>

                            {data.type === 'adjustment' && (
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-foreground">
                                        Direction <span className="text-destructive">*</span>
                                    </label>
                                    <SearchableSelect
                                        value={data.direction}
                                        onChange={(val) => setData('direction', val)}
                                        options={DIRECTION_OPTIONS}
                                        placeholder="Select direction..."
                                    />
                                    {errors.direction && (
                                        <p className="text-xs text-destructive">{errors.direction}</p>
                                    )}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-foreground">
                                    Reason / Note <span className="text-destructive">*</span>
                                </label>
                                <Input
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    placeholder="e.g. Monthly physical stock count, Damaged items"
                                />
                                {errors.reason && (
                                    <p className="text-xs text-destructive">{errors.reason}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Product / Variant Search */}
                    <div className="space-y-3 border-t pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-sm font-medium text-foreground">
                                Find Products or Variants
                            </label>
                            <span className="text-xs text-muted-foreground">
                                Click any result card to add or remove it
                            </span>
                        </div>

                        <Input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by product name, variant (e.g. Samsung Galaxy A55 5G), SKU, or barcode..."
                            leftIcon={searching ? Loader2 : Search}
                        />

                        {searchQuery.trim() === '' ? (
                            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                                Start typing above to search products or variants...
                            </div>
                        ) : searching ? (
                            <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                                Searching matching products and variants...
                            </div>
                        ) : searchResults.length === 0 ? (
                            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                                No matching products or variants found for &ldquo;{searchQuery}&rdquo;.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {searchResults.map((item) => {
                                    const isSelected = selectedIds.has(item.id);
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => toggleSelectItem(item)}
                                            className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-all cursor-pointer ${
                                                isSelected
                                                    ? 'border-primary bg-primary/5'
                                                    : 'border-border hover:border-primary/50 hover:bg-muted/40'
                                            }`}
                                        >
                                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border bg-muted flex items-center justify-center">
                                                {item.image_url ? (
                                                    <img
                                                        src={item.image_url}
                                                        alt={item.product_name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <Package className="h-5 w-5 text-muted-foreground" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="truncate text-sm font-medium text-foreground">
                                                        {item.product_name}
                                                    </p>
                                                    {isSelected && (
                                                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                                                    )}
                                                </div>
                                                {item.variant_name && (
                                                    <Badge variant="secondary" className="text-[11px]">
                                                        {item.variant_name}
                                                    </Badge>
                                                )}
                                                <div className="flex items-center justify-between text-xs text-muted-foreground">
                                                    <span className="truncate">SKU: {item.sku || '-'}</span>
                                                    <span className="font-medium text-foreground">
                                                        Stock: {item.available}
                                                    </span>
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Selected Items Table */}
                    <div className="space-y-3 border-t pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h3 className="text-sm font-semibold text-foreground">
                                Selected Products &amp; Quantities
                            </h3>
                            <div className="flex items-center gap-2">
                                <Badge variant="outline">Items: {selectedItems.length}</Badge>
                                <Badge variant="outline">Total Qty: {totals.totalQty}</Badge>
                                <Badge variant="secondary">
                                    Total Cost: ৳{totals.totalValue.toLocaleString()}
                                </Badge>
                            </div>
                        </div>

                        {errors.items && (
                            <p className="text-xs text-destructive">{errors.items}</p>
                        )}

                        {selectedItems.length === 0 ? (
                            <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                                No items selected yet. Search and click on any product card above.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                                            <th className="py-2.5 pr-4">Product / Variant</th>
                                            <th className="py-2.5 px-3">Current</th>
                                            <th className="py-2.5 px-3 w-36">Qty</th>
                                            <th className="py-2.5 px-3">After</th>
                                            <th className="py-2.5 px-3 w-40">Unit Cost (৳)</th>
                                            <th className="py-2.5 px-3 text-right">Line Total</th>
                                            <th className="py-2.5 pl-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {selectedItems.map((item) => {
                                            const afterQty = isOutbound
                                                ? item.available - item.quantity
                                                : item.available + item.quantity;
                                            const lineTotal = item.quantity * item.unit_cost;
                                            const invalidOutbound = isOutbound && afterQty < 0;

                                            return (
                                                <tr key={item.id}>
                                                    <td className="py-3 pr-4">
                                                        <div className="font-medium text-foreground">
                                                            {item.product_name}
                                                        </div>
                                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                            <span>SKU: {item.sku || '-'}</span>
                                                            {item.variant_name && (
                                                                <Badge variant="outline" className="text-[11px]">
                                                                    {item.variant_name}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-3 font-medium">
                                                        {item.available}
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <Input
                                                            type="number"
                                                            min={1}
                                                            value={item.quantity}
                                                            onChange={(e) =>
                                                                updateItemField(
                                                                    item.id,
                                                                    'quantity',
                                                                    Number(e.target.value)
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <Badge
                                                            variant={
                                                                invalidOutbound ? 'destructive' : 'secondary'
                                                            }
                                                        >
                                                            {afterQty}
                                                        </Badge>
                                                    </td>
                                                    <td className="py-3 px-3">
                                                        <Input
                                                            type="number"
                                                            min={0}
                                                            step="0.01"
                                                            value={item.unit_cost}
                                                            onChange={(e) =>
                                                                updateItemField(
                                                                    item.id,
                                                                    'unit_cost',
                                                                    Number(e.target.value)
                                                                )
                                                            }
                                                        />
                                                    </td>
                                                    <td className="py-3 px-3 text-right font-medium">
                                                        ৳{lineTotal.toLocaleString()}
                                                    </td>
                                                    <td className="py-3 pl-3 text-right">
                                                        <Button
                                                            type="button"
                                                            variant="destructive"
                                                            size="icon"
                                                            onClick={() => removeItem(item.id)}
                                                            title="Remove item"
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Submit Footer */}
                    <div className="flex items-center justify-end gap-3 border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.visit('/admin/stock-adjustments')}
                        >
                            <ArrowLeft />
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            loading={processing}
                            disabled={processing || selectedItems.length === 0}
                        >
                            <PackageCheck />
                            Save Adjustment &amp; Print Invoice
                        </Button>
                    </div>
                </Card>
            </form>
        </AdminLayout>
    );
}
