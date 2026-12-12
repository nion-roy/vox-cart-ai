import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Filter, Mail, Phone, RotateCcw, Users } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';

interface CustomerRow {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    preferred_language: string;
    status: string;
    created_at: string;
}

interface CustomersProps {
    customers: LaravelPaginator<CustomerRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Customers({ customers, filters = {} }: CustomersProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/admin/customers',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: customers?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/customers');
    };

    const currentPage = customers.current_page ?? 1;
    const perPage = customers.per_page ?? 10;

    return (
        <AdminLayout
            title="Customers"
            subtitle="Manage customer accounts, contact details, and account status"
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
                            placeholder="Search by name, phone or email..."
                            perPage={perPage}
                        />

                        <div className="w-full lg:w-44">
                            <SearchableSelect
                                leftIcon={Filter}
                                value={status}
                                onChange={setStatus}
                                placeholder="All Statuses"
                                allowClear
                                options={[
                                    { value: 'active', label: 'Active' },
                                    { value: 'suspended', label: 'Suspended' },
                                ]}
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
                    <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Customer Name</th>
                                <th className="px-4 py-3">Contact Details</th>
                                <th className="px-4 py-3">Language</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="w-36 px-4 py-3 text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {customers.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-slate-400">
                                        <Users size={32} className="mx-auto mb-2 text-slate-300" />
                                        No registered customers found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                customers.data.map((c, index) => (
                                    <tr key={c.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + index + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="text-sm font-bold text-slate-900">{c.name}</div>
                                        </td>
                                        <td className="space-y-0.5 px-4 py-3">
                                            {c.phone ? (
                                                <div className="flex items-center font-mono text-slate-700">
                                                    <Phone size={11} className="mr-1.5 text-slate-400" />
                                                    {c.phone}
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-slate-400">No phone</span>
                                            )}
                                            {c.email && (
                                                <div className="flex items-center text-[11px] text-slate-500">
                                                    <Mail size={11} className="mr-1.5 text-slate-400" />
                                                    {c.email}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 uppercase text-slate-600">
                                            {c.preferred_language}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={c.status === 'active' ? 'success' : 'destructive'}>
                                                {c.status.toUpperCase()}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => router.patch(`/admin/customers/${c.id}/toggle`)}
                                            >
                                                {c.status === 'active' ? 'Suspend' : 'Activate'}
                                            </Button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={customers} />
            </Card>
        </AdminLayout>
    );
}
