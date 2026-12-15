import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Boxes, Printer } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';
import type { PageProps } from '@/types';

interface BatchMovementRow {
    id: number;
    type: string;
    quantity_delta: number;
    quantity_after: number;
    unit_cost: number | null;
    total_cost: number | null;
    reason: string | null;
    inventory?: {
        id: number;
        product?: { id: number; name: string; slug: string; sku: string } | null;
        variant?: { id: number; name: string; sku: string } | null;
    } | null;
}

interface AdjustmentBatch {
    id: number;
    reference_number: string;
    type: string;
    direction: string;
    reason: string;
    total_items: number;
    total_quantity: number;
    total_cost: number;
    adjusted_at: string;
    user?: { id: number; name: string; email?: string } | null;
    movements: BatchMovementRow[];
}

export default function StockAdjustmentInvoice({ batch }: { batch: AdjustmentBatch }) {
    const { app } = usePage<PageProps>().props;

    const formattedDate = batch.adjusted_at
        ? new Date(batch.adjusted_at).toLocaleString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '';

    const isLoss = batch.type === 'damage' || batch.type === 'loss' || (batch.type === 'adjustment' && batch.direction === 'out');

    return (
        <AdminLayout
            title={`Adjustment Invoice #${batch.reference_number}`}
            subtitle="A4 printable stock adjustment voucher & item breakdown"
            headerActions={
                <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <Link href="/admin/stock-adjustments">
                        <Button variant="outline">
                            <ArrowLeft />
                            New Adjustment
                        </Button>
                    </Link>
                    <Link href="/admin/inventory">
                        <Button variant="outline">
                            <Boxes />
                            Stock Management
                        </Button>
                    </Link>
                    <Button type="button" onClick={() => window.print()}>
                        <Printer />
                        Print A4 Invoice
                    </Button>
                </div>
            }
        >
            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 12mm;
                    }
                    html, body {
                        width: 210mm !important;
                        height: auto !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                    }
                }
            `}</style>

            <div className="mx-auto flex justify-center py-2 print:m-0 print:block print:p-0">
                <div className="flex min-h-[273mm] w-full max-w-[210mm] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-8 text-xs text-slate-800 shadow-sm print:min-h-[273mm] print:w-full print:rounded-none print:border-0 print:p-0 print:shadow-none">
                    <div className="space-y-6">
                        {/* Header */}
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
                            <div>
                                <h2 className="text-2xl font-extrabold uppercase tracking-tight text-slate-900">
                                    {app.name}
                                </h2>
                                <p className="mt-1 text-xs font-medium text-slate-500">
                                    Inventory &amp; Stock Adjustment Voucher
                                </p>
                            </div>
                            <div className="text-right">
                                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                    Reference Number
                                </div>
                                <div className="mt-0.5 font-mono text-lg font-extrabold text-slate-900">
                                    #{batch.reference_number}
                                </div>
                                <div className="mt-1 text-xs text-slate-500">{formattedDate}</div>
                            </div>
                        </div>

                        {/* Batch Metadata */}
                        <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4">
                            <div>
                                <div className="text-[11px] font-medium text-slate-500">Adjustment Type</div>
                                <div className="mt-1">
                                    <Badge variant={isLoss ? 'destructive' : 'success'}>{batch.type}</Badge>
                                </div>
                            </div>
                            <div>
                                <div className="text-[11px] font-medium text-slate-500">Prepared By</div>
                                <div className="mt-1 font-semibold text-slate-900">
                                    {batch.user?.name ?? 'System'}
                                </div>
                            </div>
                            <div>
                                <div className="text-[11px] font-medium text-slate-500">Total Items / Qty</div>
                                <div className="mt-1 font-mono font-semibold text-slate-900">
                                    {batch.total_items} items ({isLoss ? '-' : '+'}
                                    {batch.total_quantity} units)
                                </div>
                            </div>
                            <div>
                                <div className="text-[11px] font-medium text-slate-500">Total Valuation</div>
                                <div className="mt-1 font-mono font-bold text-slate-900">
                                    {formatPrice(batch.total_cost)}
                                </div>
                            </div>
                            <div className="col-span-2 border-t border-slate-200 pt-3 sm:col-span-4">
                                <span className="text-[11px] font-medium text-slate-500">Reason / Note: </span>
                                <span className="font-semibold text-slate-800">{batch.reason}</span>
                            </div>
                        </div>

                        {/* Items Table */}
                        <div className="overflow-hidden rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-100/80 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        <th className="w-12 px-3 py-3 text-center">SL</th>
                                        <th className="px-4 py-3">Product / Variant</th>
                                        <th className="px-4 py-3">SKU</th>
                                        <th className="px-4 py-3 text-right">Qty Change</th>
                                        <th className="px-4 py-3 text-right">Stock After</th>
                                        <th className="px-4 py-3 text-right">Unit Cost</th>
                                        <th className="px-4 py-3 text-right">Total Cost</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {batch.movements.map((m, idx) => (
                                        <tr key={m.id}>
                                            <td className="px-3 py-3 text-center font-mono text-slate-500">
                                                {idx + 1}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900">
                                                    {m.inventory?.product?.name ?? 'Product'}
                                                </div>
                                                {m.inventory?.variant && (
                                                    <div className="text-[11px] text-slate-500">
                                                        {m.inventory.variant.name}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 font-mono text-slate-600">
                                                {m.inventory?.variant?.sku ?? m.inventory?.product?.sku ?? '-'}
                                            </td>
                                            <td
                                                className={`px-4 py-3 text-right font-mono font-bold ${
                                                    m.quantity_delta >= 0 ? 'text-emerald-700' : 'text-red-700'
                                                }`}
                                            >
                                                {m.quantity_delta >= 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono text-slate-700">
                                                {m.quantity_after}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono text-slate-700">
                                                {m.unit_cost !== null ? formatPrice(m.unit_cost) : '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                                                {m.total_cost !== null ? formatPrice(m.total_cost) : '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                                <tfoot>
                                    <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold text-slate-900">
                                        <td colSpan={3} className="px-4 py-3 text-right uppercase">
                                            Grand Total
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono">
                                            {isLoss ? '-' : '+'}
                                            {batch.total_quantity}
                                        </td>
                                        <td />
                                        <td />
                                        <td className="px-4 py-3 text-right font-mono text-sm">
                                            {formatPrice(batch.total_cost)}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    {/* Footer & Signatures */}
                    <div className="mt-12 space-y-8 pt-8">
                        <div className="grid grid-cols-3 gap-8 text-center text-xs text-slate-600">
                            <div className="border-t border-slate-300 pt-2">Prepared By</div>
                            <div className="border-t border-slate-300 pt-2">Store / Warehouse Manager</div>
                            <div className="border-t border-slate-300 pt-2">Authorized Signature</div>
                        </div>
                        <div className="border-t border-slate-100 pt-3 text-center text-[11px] text-slate-400">
                            Generated by {app.name} Inventory System • #{batch.reference_number}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
