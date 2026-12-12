import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface InventoryRow {
    id: number;
    quantity: number;
    reserved_quantity: number;
    sold_quantity: number;
    low_stock_threshold: number;
    product?: { name: string; sku: string } | null;
    variant?: { name: string; sku: string } | null;
}

export default function Inventory({ inventories }: { inventories: { data: InventoryRow[] } }) {
    const [deltas, setDeltas] = useState<Record<number, string>>({});

    const adjust = (id: number) => {
        const delta = parseInt(deltas[id] ?? '0', 10);
        if (!delta) return;
        router.post(
            `/admin/inventory/${id}/adjust`,
            { delta, reason: 'Manual admin stock adjustment' },
            { onSuccess: () => setDeltas((prev) => ({ ...prev, [id]: '' })) }
        );
    };

    return (
        <AdminLayout title="Inventory">
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50 text-xs text-muted-foreground">
                        <tr>
                            <th className="px-4 py-3">Product</th>
                            <th className="px-4 py-3">SKU</th>
                            <th className="px-4 py-3">Available</th>
                            <th className="px-4 py-3">Reserved</th>
                            <th className="px-4 py-3">Sold</th>
                            <th className="px-4 py-3">Adjust (+/-)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {inventories.data.map((inv) => {
                            const available = Math.max(0, inv.quantity - inv.reserved_quantity);
                            const isLow = available <= inv.low_stock_threshold;
                            return (
                                <tr key={inv.id}>
                                    <td className="px-4 py-3 font-medium">
                                        {inv.product?.name}
                                        {inv.variant && (
                                            <span className="block text-xs text-muted-foreground">{inv.variant.name}</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-muted-foreground">
                                        {inv.variant?.sku ?? inv.product?.sku}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge variant={isLow ? 'destructive' : 'success'}>{available}</Badge>
                                    </td>
                                    <td className="px-4 py-3">{inv.reserved_quantity}</td>
                                    <td className="px-4 py-3">{inv.sold_quantity}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="number"
                                                value={deltas[inv.id] ?? ''}
                                                onChange={(e) => setDeltas((p) => ({ ...p, [inv.id]: e.target.value }))}
                                                placeholder="+10 or -2"
                                                className="h-8 w-24"
                                            />
                                            <Button size="sm" variant="outline" onClick={() => adjust(inv.id)}>
                                                Apply
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </AdminLayout>
    );
}
