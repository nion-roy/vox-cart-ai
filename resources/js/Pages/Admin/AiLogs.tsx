import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Activity, Bot, Filter, RotateCcw } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';

interface ActionLogRow {
    id: number;
    intent: string;
    status: string;
    result_summary: string | null;
    created_at: string;
}

interface ProviderLogRow {
    id: number;
    provider: string;
    model: string;
    latency_ms: number;
    tokens_used: number | null;
    status: string;
    error_message?: string | null;
    created_at: string;
}

interface AiLogsProps {
    actionLogs: LaravelPaginator<ActionLogRow>;
    providerLogs: LaravelPaginator<ProviderLogRow>;
    filters?: {
        tab?: 'actions' | 'providers';
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function AiLogs({ actionLogs, providerLogs, filters = {} }: AiLogsProps) {
    const activeTab = filters.tab === 'providers' ? 'providers' : 'actions';
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const switchTab = (tab: 'actions' | 'providers') => {
        setSearch('');
        setStatus('');
        router.get('/admin/ai', { tab }, { preserveState: false });
    };

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/ai',
            {
                tab: activeTab,
                search: search || undefined,
                status: status || undefined,
                per_page: filters.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/ai', { tab: activeTab });
    };

    const activePagination = activeTab === 'providers' ? providerLogs : actionLogs;
    const currentPage = activePagination.current_page ?? 1;
    const perPage = activePagination.per_page ?? 10;

    const statusOptions =
        activeTab === 'providers'
            ? [
                  { value: 'success', label: 'Success' },
                  { value: 'fallback', label: 'Fallback' },
                  { value: 'error', label: 'Error' },
              ]
            : [
                  { value: 'executed', label: 'Executed' },
                  { value: 'clarification_required', label: 'Clarification Required' },
                  { value: 'confirmation_required', label: 'Confirmation Required' },
                  { value: 'denied', label: 'Denied' },
                  { value: 'failed', label: 'Failed' },
              ];

    return (
        <AdminLayout title="Voice AI & Provider Logs" subtitle="Monitor AI intent actions and LLM provider telemetry">
            <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => switchTab('actions')}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                            activeTab === 'actions'
                                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                : 'border-border bg-card text-foreground hover:bg-muted'
                        }`}
                    >
                        <Bot className="h-4 w-4" />
                        AI Action Logs ({actionLogs.total})
                    </button>
                    <button
                        type="button"
                        onClick={() => switchTab('providers')}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                            activeTab === 'providers'
                                ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                : 'border-border bg-card text-foreground hover:bg-muted'
                        }`}
                    >
                        <Activity className="h-4 w-4" />
                        Provider Telemetry ({providerLogs.total})
                    </button>
                </div>

                <Card className="h-fit overflow-hidden p-0">
                    <div className="border-b border-slate-100 bg-white p-4">
                        <form
                            onSubmit={handleFilter}
                            className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                        >
                            <TableSearch
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={
                                    activeTab === 'providers'
                                        ? 'Search provider, model, or error...'
                                        : 'Search by intent or summary...'
                                }
                                perPage={perPage}
                            />
                            <div className="w-full sm:w-48">
                                <SearchableSelect
                                    value={status}
                                    onChange={setStatus}
                                    placeholder="All Statuses"
                                    allowClear
                                    options={statusOptions}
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
                        {activeTab === 'actions' ? (
                            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        <th className="w-12 px-3 py-3 text-center">SL</th>
                                        <th className="px-4 py-3">Intent</th>
                                        <th className="px-4 py-3">Result Summary</th>
                                        <th className="px-4 py-3 text-center">Status</th>
                                        <th className="px-4 py-3 text-right">Time</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {actionLogs.data.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className="py-12 text-center text-slate-400">
                                                <Bot size={32} className="mx-auto mb-2 text-slate-300" />
                                                No AI action logs found.
                                            </td>
                                        </tr>
                                    ) : (
                                        actionLogs.data.map((log, idx) => (
                                            <tr key={log.id} className="transition-colors hover:bg-slate-50/80">
                                                <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                    {(currentPage - 1) * perPage + idx + 1}
                                                </td>
                                                <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                                                    {log.intent}
                                                </td>
                                                <td className="max-w-md px-4 py-3 text-slate-600">
                                                    <p className="line-clamp-2">{log.result_summary || '-'}</p>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <Badge
                                                        variant={
                                                            log.status === 'executed'
                                                                ? 'success'
                                                                : log.status === 'denied' || log.status === 'failed'
                                                                  ? 'destructive'
                                                                  : 'secondary'
                                                        }
                                                    >
                                                        {log.status}
                                                    </Badge>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right text-slate-500">
                                                    {new Date(log.created_at).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        ) : (
                            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        <th className="w-12 px-3 py-3 text-center">SL</th>
                                        <th className="px-4 py-3">Provider / Model</th>
                                        <th className="px-4 py-3 text-center">Latency</th>
                                        <th className="px-4 py-3 text-center">Tokens</th>
                                        <th className="px-4 py-3 text-center">Status</th>
                                        <th className="px-4 py-3">Error / Note</th>
                                        <th className="px-4 py-3 text-right">Time</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-slate-700">
                                    {providerLogs.data.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className="py-12 text-center text-slate-400">
                                                <Activity size={32} className="mx-auto mb-2 text-slate-300" />
                                                No provider telemetry logs found.
                                            </td>
                                        </tr>
                                    ) : (
                                        providerLogs.data.map((p, idx) => (
                                            <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                                                <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                    {(currentPage - 1) * perPage + idx + 1}
                                                </td>
                                                <td className="px-4 py-3 font-semibold text-slate-900">
                                                    {p.provider} · <span className="font-mono font-normal">{p.model}</span>
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono">{p.latency_ms}ms</td>
                                                <td className="px-4 py-3 text-center font-mono">{p.tokens_used ?? 0}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <Badge variant={p.status === 'success' ? 'success' : 'warning'}>
                                                        {p.status}
                                                    </Badge>
                                                </td>
                                                <td className="max-w-xs px-4 py-3 text-destructive">
                                                    <p className="line-clamp-2">{p.error_message || '-'}</p>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right text-slate-500">
                                                    {new Date(p.created_at).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        )}
                    </div>

                    <Pagination pagination={activePagination} />
                </Card>
            </div>
        </AdminLayout>
    );
}
