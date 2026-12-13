import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Filter, History, RotateCcw, User } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';

interface AuditLogRow {
    id: number;
    event: string;
    auditable_type: string | null;
    auditable_id: number | null;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    ip_address: string | null;
    created_at: string;
    user?: { id: number; name: string; phone: string | null; email: string | null } | null;
}

export default function AuditLogs({
    logs,
    filters = {},
}: {
    logs: LaravelPaginator<AuditLogRow>;
    filters?: { search?: string; category?: string; per_page?: number };
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [category, setCategory] = useState(filters.category ?? '');

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/admin/audit-logs',
            {
                search: search || undefined,
                category: category || undefined,
                per_page: logs?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setCategory('');
        router.get('/admin/audit-logs');
    };

    const currentPage = logs.current_page ?? 1;
    const perPage = logs.per_page ?? 15;

    return (
        <AdminLayout
            title="System Activity & Audit Logs"
            subtitle="Complete trail of who did what across orders, auth, customers, reviews, and settings"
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
                            placeholder="Search by event, user name, phone, or IP..."
                            perPage={perPage}
                        />

                        <div className="w-full lg:w-44">
                            <SearchableSelect
                                leftIcon={Filter}
                                value={category}
                                onChange={setCategory}
                                placeholder="All Event Groups"
                                allowClear
                                options={[
                                    { value: 'order', label: 'Orders' },
                                    { value: 'auth', label: 'Authentication' },
                                    { value: 'customer', label: 'Customers' },
                                    { value: 'lead', label: 'Marketing Leads' },
                                    { value: 'review', label: 'Reviews' },
                                    { value: 'settings', label: 'Settings' },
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
                    <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Actor</th>
                                <th className="px-4 py-3">Event</th>
                                <th className="px-4 py-3">Target</th>
                                <th className="px-4 py-3">Changes / Details</th>
                                <th className="px-4 py-3">IP Address</th>
                                <th className="px-4 py-3">Time</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {logs.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-slate-400">
                                        <History size={32} className="mx-auto mb-2 text-slate-300" />
                                        No activity logs recorded yet.
                                    </td>
                                </tr>
                            ) : (
                                logs.data.map((log, index) => (
                                    <tr key={log.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + index + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            {log.user ? (
                                                <div>
                                                    <div className="flex items-center gap-1 font-semibold text-slate-900">
                                                        <User className="h-3 w-3 text-slate-400" />
                                                        {log.user.name}
                                                    </div>
                                                    <div className="font-mono text-[11px] text-slate-500">
                                                        {log.user.phone || log.user.email}
                                                    </div>
                                                </div>
                                            ) : (
                                                <span className="text-slate-400">Guest / System</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge variant="outline" className="font-mono text-[11px]">
                                                {log.event}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                                            {log.auditable_type
                                                ? `${log.auditable_type.split('\\').pop()} #${log.auditable_id ?? ''}`
                                                : '-'}
                                        </td>
                                        <td className="max-w-xs px-4 py-3 font-mono text-[11px] text-slate-600">
                                            {log.old_values && (
                                                <div className="truncate text-rose-600">
                                                    Old: {JSON.stringify(log.old_values)}
                                                </div>
                                            )}
                                            {log.new_values && (
                                                <div className="truncate text-emerald-700">
                                                    New: {JSON.stringify(log.new_values)}
                                                </div>
                                            )}
                                            {!log.old_values && !log.new_values && '-'}
                                        </td>
                                        <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                                            {log.ip_address || '-'}
                                        </td>
                                        <td className="px-4 py-3 text-[11px] text-slate-500">
                                            {new Date(log.created_at).toLocaleString()}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={logs} />
            </Card>
        </AdminLayout>
    );
}
