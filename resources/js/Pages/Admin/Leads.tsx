import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Link, router } from '@inertiajs/react';
import {
    Eye,
    Filter,
    Mail,
    MapPin,
    MessageSquare,
    Phone,
    RotateCcw,
    ShoppingBag,
    UserPlus,
    X,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import { formatPrice } from '@/lib/utils';

interface LeadCartItem {
    product_id: number;
    name: string;
    sku?: string;
    variant_name?: string | null;
    quantity: number;
    unit_price: number;
    line_total: number;
}

interface LeadRow {
    id: number;
    customer_name: string | null;
    customer_phone: string;
    customer_email: string | null;
    address_line_1: string | null;
    district: string | null;
    city: string | null;
    cart_items: LeadCartItem[] | null;
    cart_total: number;
    status: string;
    last_activity_at: string | null;
    converted_order?: { id: number; order_number: string } | null;
}

export default function Leads({
    leads,
    filters = {},
}: {
    leads: LaravelPaginator<LeadRow>;
    filters?: { search?: string; status?: string; per_page?: number };
}) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkProcessing, setBulkProcessing] = useState(false);
    const [detailLead, setDetailLead] = useState<LeadRow | null>(null);

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/admin/leads',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: leads?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/leads');
    };

    const updateStatus = (leadId: number, nextStatus: string) => {
        router.patch(`/admin/leads/${leadId}/status`, { status: nextStatus }, { preserveScroll: true });
    };

    const allVisibleSelected = leads.data.length > 0 && leads.data.every((l) => selectedIds.includes(l.id));

    const toggleSelectAll = () => {
        if (allVisibleSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(leads.data.map((l) => l.id));
        }
    };

    const toggleSelectOne = (leadId: number) => {
        setSelectedIds((prev) =>
            prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
        );
    };

    const runBulkAction = (action: 'convert' | 'incomplete' | 'contacted' | 'converted' | 'lost') => {
        if (selectedIds.length === 0) return;
        setBulkProcessing(true);
        router.post(
            '/admin/leads/bulk-action',
            { lead_ids: selectedIds, action },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
                onFinish: () => setBulkProcessing(false),
            }
        );
    };

    const currentPage = leads.current_page ?? 1;
    const perPage = leads.per_page ?? 15;

    return (
        <AdminLayout
            title="Marketing Leads (Incomplete Checkout)"
            subtitle="Customers who entered their phone number on checkout — follow up with them for marketing & conversion"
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
                            placeholder="Search by phone, customer name, or city..."
                            perPage={perPage}
                        />

                        <div className="w-full lg:w-44">
                            <SearchableSelect
                                leftIcon={Filter}
                                value={status}
                                onChange={setStatus}
                                placeholder="All Lead Statuses"
                                allowClear
                                options={[
                                    { value: 'incomplete', label: 'Incomplete' },
                                    { value: 'contacted', label: 'Contacted' },
                                    { value: 'converted', label: 'Converted' },
                                    { value: 'lost', label: 'Lost' },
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

                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 bg-indigo-50/80 px-4 py-2.5 text-xs">
                        <span className="font-semibold text-indigo-900">
                            {selectedIds.length} lead(s) selected
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => runBulkAction('convert')}
                                loading={bulkProcessing}
                                className="h-8 gap-1 px-3 text-xs"
                            >
                                <ShoppingBag className="h-3.5 w-3.5" />
                                Convert Selected to Orders
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => runBulkAction('contacted')}
                                disabled={bulkProcessing}
                                className="h-8 bg-white px-2.5 text-xs"
                            >
                                Mark Contacted
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => runBulkAction('lost')}
                                disabled={bulkProcessing}
                                className="h-8 bg-white px-2.5 text-xs"
                            >
                                Mark Lost
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => setSelectedIds([])}
                                className="h-8 px-2.5 text-xs"
                            >
                                Clear
                            </Button>
                        </div>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-10 px-3 py-3 text-center">
                                    <div className="flex justify-center">
                                        <Checkbox
                                            checked={allVisibleSelected}
                                            onCheckedChange={toggleSelectAll}
                                            aria-label="Select all leads"
                                        />
                                    </div>
                                </th>
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Customer &amp; Phone</th>
                                <th className="px-4 py-3">Location</th>
                                <th className="px-4 py-3">Products Trying to Order</th>
                                <th className="px-4 py-3 text-right">Cart Value</th>
                                <th className="w-36 px-4 py-3">Lead Status</th>
                                <th className="w-40 px-4 py-3 text-center">Marketing Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {leads.data.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="py-12 text-center text-slate-400">
                                        <UserPlus size={32} className="mx-auto mb-2 text-slate-300" />
                                        No checkout leads captured yet.
                                    </td>
                                </tr>
                            ) : (
                                leads.data.map((lead, index) => {
                                    const cleanWaPhone = lead.customer_phone.replace(/[^0-9]/g, '');
                                    const waNumber = cleanWaPhone.startsWith('0')
                                        ? `88${cleanWaPhone}`
                                        : cleanWaPhone;
                                    const productListText = (lead.cart_items ?? [])
                                        .map((i) => `${i.name} (${i.quantity})`)
                                        .join(', ');
                                    const waText = encodeURIComponent(
                                        `Hello ${lead.customer_name || ''}, we noticed you were checking out ${productListText}. Need any help completing your order?`
                                    );

                                    return (
                                        <tr
                                            key={lead.id}
                                            className={`transition-colors hover:bg-slate-50/80 ${
                                                selectedIds.includes(lead.id) ? 'bg-indigo-50/40' : ''
                                            }`}
                                        >
                                            <td className="px-3 py-3 text-center">
                                                <div className="flex justify-center">
                                                    <Checkbox
                                                        checked={selectedIds.includes(lead.id)}
                                                        onCheckedChange={() => toggleSelectOne(lead.id)}
                                                        aria-label={`Select lead ${lead.customer_phone}`}
                                                    />
                                                </div>
                                            </td>
                                            <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                {(currentPage - 1) * perPage + index + 1}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-bold text-slate-900">
                                                    {lead.customer_name || 'Guest Customer'}
                                                </div>
                                                <div className="mt-0.5 flex items-center font-mono text-slate-700">
                                                    <Phone size={11} className="mr-1 text-slate-400" />
                                                    {lead.customer_phone}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-600">
                                                {lead.city || lead.address_line_1 ? (
                                                    <div className="flex items-start gap-1">
                                                        <MapPin size={12} className="mt-0.5 shrink-0 text-slate-400" />
                                                        <span>
                                                            {[lead.address_line_1, lead.district, lead.city]
                                                                .filter(Boolean)
                                                                .join(', ')}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400">Not entered yet</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="space-y-1">
                                                    {(lead.cart_items ?? []).map((item, idx) => (
                                                        <div key={idx} className="text-xs text-slate-800">
                                                            <span className="font-medium">{item.name}</span>{' '}
                                                            {item.variant_name && (
                                                                <span className="text-slate-500">({item.variant_name})</span>
                                                            )}{' '}
                                                            × <span className="font-mono font-semibold">{item.quantity}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                                {formatPrice(lead.cart_total)}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="w-40">
                                                    <SearchableSelect
                                                        value={lead.status}
                                                        onChange={(val) => updateStatus(lead.id, val)}
                                                        placeholder="Select status..."
                                                        options={[
                                                            { value: 'incomplete', label: 'Incomplete' },
                                                            { value: 'contacted', label: 'Contacted' },
                                                            { value: 'converted', label: 'Converted' },
                                                            { value: 'lost', label: 'Lost' },
                                                        ]}
                                                    />
                                                </div>
                                                {lead.converted_order && (
                                                    <Link
                                                        href={`/admin/orders/${lead.converted_order.order_number}/details`}
                                                        className="mt-1 inline-block"
                                                    >
                                                        <Badge variant="success" className="text-[10px] hover:opacity-80">
                                                            #{lead.converted_order.order_number}
                                                        </Badge>
                                                    </Link>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        onClick={() => setDetailLead(lead)}
                                                        title="View products customer was trying to order"
                                                        aria-label="View lead details"
                                                    >
                                                        <Eye />
                                                    </Button>
                                                    <a href={`tel:${lead.customer_phone}`} aria-label={`Call ${lead.customer_phone}`}>
                                                        <Button type="button" variant="outline" size="icon" title={`Call ${lead.customer_phone}`}>
                                                            <Phone className="text-primary" />
                                                        </Button>
                                                    </a>
                                                    <a
                                                        href={`https://wa.me/${waNumber}?text=${waText}`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label="Message on WhatsApp"
                                                    >
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            title="Message on WhatsApp"
                                                            className="bg-[#25D366] text-white hover:bg-[#1EBE5D]"
                                                        >
                                                            <MessageSquare />
                                                        </Button>
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={leads} />
            </Card>

            {/* Lead Details Modal */}
            <Dialog.Root open={detailLead !== null} onOpenChange={(open) => !open && setDetailLead(null)}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-xl -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
                            <div>
                                <Dialog.Title className="text-base font-bold text-foreground">
                                    {detailLead?.customer_name || 'Guest Customer'} — Lead Details
                                </Dialog.Title>
                                <Dialog.Description className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                    <span className="inline-flex items-center gap-1 font-mono">
                                        <Phone className="h-3 w-3" /> {detailLead?.customer_phone}
                                    </span>
                                    {detailLead?.customer_email && (
                                        <span className="inline-flex items-center gap-1">
                                            <Mail className="h-3 w-3" /> {detailLead.customer_email}
                                        </span>
                                    )}
                                </Dialog.Description>
                            </div>
                            <Dialog.Close asChild>
                                <Button type="button" size="icon" variant="ghost" aria-label="Close modal">
                                    <X />
                                </Button>
                            </Dialog.Close>
                        </div>

                        {detailLead && (
                            <div className="mt-4 space-y-4 text-xs">
                                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="text-[11px] font-semibold uppercase text-slate-500">
                                                Delivery Location
                                            </div>
                                            <div className="mt-1 text-slate-800">
                                                {[detailLead.address_line_1, detailLead.district, detailLead.city]
                                                    .filter(Boolean)
                                                    .join(', ') || 'Not entered yet'}
                                            </div>
                                        </div>
                                        <Badge variant="outline" className="capitalize">
                                            {detailLead.status}
                                        </Badge>
                                    </div>
                                    {detailLead.last_activity_at && (
                                        <div className="mt-2 text-[11px] text-slate-400">
                                            Last Activity: {new Date(detailLead.last_activity_at).toLocaleString()}
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                                        Products Trying to Order ({(detailLead.cart_items ?? []).length})
                                    </div>
                                    <div className="overflow-hidden rounded-xl border border-slate-200">
                                        <table className="w-full text-left text-xs">
                                            <thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                                                <tr>
                                                    <th className="px-3 py-2">Product</th>
                                                    <th className="px-3 py-2 text-right">Price</th>
                                                    <th className="px-3 py-2 text-center">Qty</th>
                                                    <th className="px-3 py-2 text-right">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 bg-white">
                                                {(detailLead.cart_items ?? []).map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td className="px-3 py-2.5">
                                                            <div className="font-semibold text-slate-900">
                                                                {item.name}
                                                            </div>
                                                            {(item.variant_name || item.sku) && (
                                                                <div className="text-[11px] text-slate-500">
                                                                    {[item.variant_name, item.sku].filter(Boolean).join(' · ')}
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                                                            {formatPrice(item.unit_price)}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-center font-mono font-semibold text-slate-900">
                                                            {item.quantity}
                                                        </td>
                                                        <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                                                            {formatPrice(item.line_total)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                                    <span className="font-semibold text-slate-600">Total Cart Value</span>
                                    <span className="font-mono text-base font-bold text-primary">
                                        {formatPrice(detailLead.cart_total)}
                                    </span>
                                </div>

                                <div className="flex justify-end gap-2 pt-1">
                                    <a href={`tel:${detailLead.customer_phone}`}>
                                        <Button type="button" variant="outline" size="sm">
                                            <Phone className="text-primary" />
                                            Call Customer
                                        </Button>
                                    </a>
                                    <Button type="button" variant="secondary" size="sm" onClick={() => setDetailLead(null)}>
                                        <X />
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </AdminLayout>
    );
}
