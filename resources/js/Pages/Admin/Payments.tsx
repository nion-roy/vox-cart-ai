import React from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/utils';

interface PaymentRow {
    id: number;
    gateway: string;
    reference: string;
    transaction_id: string | null;
    amount: number;
    currency: string;
    status: string;
    created_at: string;
    order?: { order_number: string; customer_name: string } | null;
}

export default function Payments({ payments }: { payments: { data: PaymentRow[] } }) {
    return (
        <AdminLayout title="Payments">
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
                <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-slate-50 text-xs text-muted-foreground">
                        <tr>
                            <th className="px-4 py-3">Reference</th>
                            <th className="px-4 py-3">Order</th>
                            <th className="px-4 py-3">Gateway</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Transaction ID</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                        {payments.data.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                                    No payment records yet.
                                </td>
                            </tr>
                        ) : (
                            payments.data.map((p) => (
                                <tr key={p.id}>
                                    <td className="px-4 py-3 font-medium">{p.reference}</td>
                                    <td className="px-4 py-3">
                                        {p.order?.order_number ?? '-'}
                                        <span className="block text-xs text-muted-foreground">
                                            {p.order?.customer_name}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 uppercase">{p.gateway}</td>
                                    <td className="px-4 py-3 font-semibold">{formatPrice(p.amount)}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant={p.status === 'paid' ? 'success' : 'secondary'}>{p.status}</Badge>
                                    </td>
                                    <td className="px-4 py-3 text-xs text-muted-foreground">{p.transaction_id ?? '-'}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </AdminLayout>
    );
}
