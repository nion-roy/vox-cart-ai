import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { CreditCard, Filter, RotateCcw } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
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

interface PaymentsProps {
    payments: LaravelPaginator<PaymentRow>;
    filters?: {
        search?: string;
        gateway?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Payments({ payments, filters = {} }: PaymentsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [gateway, setGateway] = useState(filters.gateway ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/payments',
            {
                search: search || undefined,
                gateway: gateway || undefined,
                status: status || undefined,
                per_page: payments?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setGateway('');
        setStatus('');
        router.get('/admin/payments');
    };

    const currentPage = payments.current_page ?? 1;
    const perPage = payments.per_page ?? 10;

    return (
        <AdminLayout title="Payments" subtitle="Track payment transactions, gateways, and status">
            <Card className="h-fit overflow-hidden p-0">
                <div className="border-b border-slate-100 bg-white p-4">
                    <form
                        onSubmit={handleFilter}
                        className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                    >
                        <TableSearch
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by reference, transaction ID, order # or customer..."
                            perPage={perPage}
                        />
                        <div className="w-full sm:w-40">
                            <SearchableSelect
                                value={gateway}
                                onChange={setGateway}
                                placeholder="All Gateways"
                                allowClear
                                options={[
                                    { value: 'cod', label: 'COD' },
                                    { value: 'bkash', label: 'bKash' },
                                    { value: 'sslcommerz', label: 'SSLCommerz' },
                                ]}
                            />
                        </div>
                        <div className="w-full sm:w-40">
                            <SearchableSelect
                                value={status}
                                onChange={setStatus}
                                placeholder="All Statuses"
                                allowClear
                                options={[
                                    { value: 'pending', label: 'Pending' },
                                    { value: 'paid', label: 'Paid' },
                                    { value: 'failed', label: 'Failed' },
                                    { value: 'refunded', label: 'Refunded' },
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
                                <th className="px-4 py-3">Reference</th>
                                <th className="px-4 py-3">Order</th>
                                <th className="px-4 py-3">Gateway</th>
                                <th className="px-4 py-3 text-right">Amount</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3">Transaction ID</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {payments.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-slate-400">
                                        <CreditCard size={32} className="mx-auto mb-2 text-slate-300" />
                                        No payment records found.
                                    </td>
                                </tr>
                            ) : (
                                payments.data.map((p, idx) => (
                                    <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3 font-mono font-medium text-slate-900">
                                            {p.reference}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-mono font-semibold text-slate-900">
                                                {p.order?.order_number ?? '-'}
                                            </div>
                                            {p.order?.customer_name && (
                                                <div className="text-[11px] text-slate-500">{p.order.customer_name}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 font-medium uppercase">{p.gateway}</td>
                                        <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900">
                                            {formatPrice(p.amount)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge
                                                variant={
                                                    p.status === 'paid'
                                                        ? 'success'
                                                        : p.status === 'failed'
                                                          ? 'destructive'
                                                          : 'secondary'
                                                }
                                                className="capitalize"
                                            >
                                                {p.status}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-slate-500">
                                            {p.transaction_id ?? '-'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={payments} />
            </Card>
        </AdminLayout>
    );
}
