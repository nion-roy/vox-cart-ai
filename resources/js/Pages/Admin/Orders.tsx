import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { FileText, Filter, Phone, RotateCcw, ShoppingCart } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import { formatPrice } from '@/lib/utils';

interface AdminOrderRow {
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    status: string;
    payment_status: string;
    payment_method: string;
    grand_total: number;
}

interface OrdersProps {
    orders: LaravelPaginator<AdminOrderRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

const orderStatuses = [
    'pending',
    'confirmed',
    'processing',
    'packed',
    'shipped',
    'out_for_delivery',
    'delivered',
    'cancelled',
];

export default function Orders({ orders, filters = {} }: OrdersProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/admin/orders',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: orders?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/orders');
    };

    const updateStatus = (orderId: number, nextStatus: string) => {
        router.patch(`/admin/orders/${orderId}/status`, { status: nextStatus });
    };

    const currentPage = orders.current_page ?? 1;
    const perPage = orders.per_page ?? 10;

    return (
        <AdminLayout
            title="Orders"
            subtitle="Track customer orders, payment states, and fulfillment status"
        >
            <Card className="overflow-hidden p-0">
                <div className="border-b border-slate-100 bg-white p-4">
                    <form
                        onSubmit={handleFilter}
                        className="flex w-full flex-col items-stretch gap-3 lg:flex-row lg:items-center"
                    >
                        <TableSearch
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by order #, customer name or phone..."
                            perPage={perPage}
                        />

                        <div className="w-full lg:w-48">
                            <SearchableSelect
                                leftIcon={Filter}
                                value={status}
                                onChange={setStatus}
                                placeholder="All Order Statuses"
                                allowClear
                                options={orderStatuses.map((s) => ({
                                    value: s,
                                    label: s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
                                }))}
                            />
                        </div>

                        <div className="flex shrink-0 items-center space-x-2">
                            <Button type="submit" className="flex-1 sm:flex-initial">
                                <Filter className="h-4 w-4" />
                                Filter
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={handleReset}
                                className="flex-1 sm:flex-initial"
                            >
                                <RotateCcw className="h-4 w-4" />
                                Reset
                            </Button>
                        </div>
                    </form>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Order #</th>
                                <th className="px-4 py-3">Customer</th>
                                <th className="px-4 py-3">Payment</th>
                                <th className="px-4 py-3 text-right">Total</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="w-40 px-4 py-3 text-center">Update</th>
                                <th className="w-24 px-4 py-3 text-center">Invoice</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {orders.data.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-slate-400">
                                        <ShoppingCart size={32} className="mx-auto mb-2 text-slate-300" />
                                        No orders found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                orders.data.map((o, index) => (
                                    <tr key={o.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + index + 1}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-sm font-bold text-slate-900">
                                            {o.order_number}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-semibold text-slate-900">{o.customer_name}</div>
                                            <div className="mt-0.5 flex items-center font-mono text-[11px] text-slate-500">
                                                <Phone size={11} className="mr-1 text-slate-400" />
                                                {o.customer_phone}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant="outline">
                                                {o.payment_method} · {o.payment_status}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                            {formatPrice(o.grand_total)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge>{o.status}</Badge>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <select
                                                value={o.status}
                                                onChange={(e) => updateStatus(o.id, e.target.value)}
                                                className="h-8 w-full cursor-pointer rounded-lg border border-input bg-card px-2 text-xs focus:border-primary focus:outline-none"
                                            >
                                                {orderStatuses.map((s) => (
                                                    <option key={s} value={s}>
                                                        {s}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Link href={`/admin/orders/${o.id}/invoice`}>
                                                <Button variant="outline" size="sm" className="h-8 gap-1 px-2.5 text-xs">
                                                    <FileText className="h-3.5 w-3.5" />
                                                    Invoice
                                                </Button>
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={orders} />
            </Card>
        </AdminLayout>
    );
}
