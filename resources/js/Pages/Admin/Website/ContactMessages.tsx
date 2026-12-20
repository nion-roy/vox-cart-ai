import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Eye, Filter, Mail, MailOpen, RotateCcw, Send, Trash2, X } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDeleteModal } from '@/components/shared/ConfirmDeleteModal';
import { FormModal } from '@/components/shared/FormModal';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';

interface ContactMessageRow {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    subject: string;
    message: string;
    status: 'new' | 'read' | 'replied';
    admin_reply: string | null;
    replied_at: string | null;
    replied_by_user?: { id: number; name: string } | null;
    created_at: string;
}

interface ContactMessagesProps {
    messages: LaravelPaginator<ContactMessageRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

const statusBadgeVariant: Record<ContactMessageRow['status'], 'warning' | 'secondary' | 'success'> = {
    new: 'warning',
    read: 'secondary',
    replied: 'success',
};

const statusLabel: Record<ContactMessageRow['status'], string> = {
    new: 'New',
    read: 'Read',
    replied: 'Replied',
};

export default function AdminContactMessages({ messages, filters = {} }: ContactMessagesProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [selectedMessage, setSelectedMessage] = useState<ContactMessageRow | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingMessage, setDeletingMessage] = useState<ContactMessageRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        admin_reply: '',
    });

    const openReplyModal = (item: ContactMessageRow) => {
        setSelectedMessage(item);
        clearErrors();
        setData('admin_reply', '');
        setModalOpen(true);

        if (item.status === 'new') {
            router.patch(`/admin/website/contact-messages/${item.id}/read`, {}, { preserveScroll: true });
        }
    };

    const closeModal = () => {
        setModalOpen(false);
        reset();
    };

    const submitReply = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedMessage) return;

        post(`/admin/website/contact-messages/${selectedMessage.id}/reply`, {
            preserveScroll: true,
            onSuccess: () => closeModal(),
        });
    };

    const confirmDelete = () => {
        if (!deletingMessage) return;
        setDeleteProcessing(true);
        router.delete(`/admin/website/contact-messages/${deletingMessage.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleteProcessing(false);
                setDeleteOpen(false);
            },
        });
    };

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/admin/website/contact-messages',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: messages?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/website/contact-messages');
    };

    const currentPage = messages.current_page ?? 1;
    const perPage = messages.per_page ?? 10;

    return (
        <AdminLayout
            title="Contact Messages"
            subtitle="View customer inquiries and send email replies"
        >
            <Card className="h-fit overflow-hidden p-0">
                <div className="border-b border-slate-100 bg-white p-4">
                    <form
                        onSubmit={handleFilter}
                        className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center"
                    >
                        <TableSearch
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by name, email, phone, or subject..."
                            perPage={perPage}
                        />
                        <div className="w-full sm:w-44">
                            <SearchableSelect
                                value={status}
                                onChange={setStatus}
                                placeholder="All Statuses"
                                allowClear
                                options={[
                                    { value: 'new', label: 'New' },
                                    { value: 'read', label: 'Read' },
                                    { value: 'replied', label: 'Replied' },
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
                    <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="w-12 px-3 py-3 text-center">SL</th>
                                <th className="px-4 py-3">Sender</th>
                                <th className="px-4 py-3">Subject &amp; Message</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3">Received</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {messages.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-12 text-center text-slate-400">
                                        <MailOpen size={32} className="mx-auto mb-2 text-slate-300" />
                                        No contact messages found.
                                    </td>
                                </tr>
                            ) : (
                                messages.data.map((item, idx) => (
                                    <tr key={item.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <p className="font-semibold text-slate-900">{item.name}</p>
                                            <p className="text-[11px] text-slate-500">{item.email}</p>
                                            {item.phone && (
                                                <p className="font-mono text-[11px] text-slate-400">{item.phone}</p>
                                            )}
                                        </td>
                                        <td className="max-w-xs px-4 py-3">
                                            <p className="truncate font-semibold text-slate-900">{item.subject}</p>
                                            <p className="line-clamp-1 text-[11px] text-slate-500">{item.message}</p>
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={statusBadgeVariant[item.status]}>
                                                {statusLabel[item.status]}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-slate-500">
                                            <p>{new Date(item.created_at).toLocaleString()}</p>
                                            {item.replied_at && (
                                                <p className="text-[11px] text-emerald-600">
                                                    Replied {new Date(item.replied_at).toLocaleDateString()}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openReplyModal(item)}
                                                    title="View & Reply"
                                                >
                                                    <Eye />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingMessage(item);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Message"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <Pagination pagination={messages} />
            </Card>

            <FormModal
                open={modalOpen}
                onOpenChange={(open) => !open && closeModal()}
                title={selectedMessage ? `Message: ${selectedMessage.subject}` : 'Contact Message'}
                description={
                    selectedMessage
                        ? `From ${selectedMessage.name} (${selectedMessage.email})${selectedMessage.phone ? ` · ${selectedMessage.phone}` : ''}`
                        : undefined
                }
                maxWidthClass="max-w-2xl"
            >
                {selectedMessage && (
                    <form onSubmit={submitReply} className="space-y-4">
                        <div className="rounded-xl border border-border bg-muted/40 p-4">
                            <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                                <span className="font-semibold text-foreground">Customer Message</span>
                                <Badge variant={statusBadgeVariant[selectedMessage.status]}>
                                    {statusLabel[selectedMessage.status]}
                                </Badge>
                            </div>
                            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                                {selectedMessage.message}
                            </p>
                        </div>

                        {selectedMessage.replied_at && selectedMessage.admin_reply && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                                <p className="mb-1 text-xs font-semibold text-emerald-800">
                                    Last Reply ({new Date(selectedMessage.replied_at).toLocaleString()}
                                    {selectedMessage.replied_by_user ? ` by ${selectedMessage.replied_by_user.name}` : ''})
                                </p>
                                <p className="whitespace-pre-line text-sm text-emerald-950">
                                    {selectedMessage.admin_reply}
                                </p>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="admin-reply" required>
                                Reply Message (Will be sent via email to {selectedMessage.email})
                            </Label>
                            <Textarea
                                id="admin-reply"
                                rows={4}
                                value={data.admin_reply}
                                onChange={(e) => setData('admin_reply', e.target.value)}
                                placeholder="Write your reply to the customer..."
                                error={errors.admin_reply}
                                required
                            />
                        </div>

                        <div className="sticky -bottom-5 z-10 -mx-5 flex items-center justify-end gap-2 border-t border-border bg-card px-5 py-3.5 sm:-bottom-6 sm:-mx-6 sm:px-6">
                            <Button type="button" variant="outline" onClick={closeModal}>
                                <X />
                                Close
                            </Button>
                            <Button type="submit" loading={processing}>
                                <Send />
                                {selectedMessage.status === 'replied' ? 'Send Updated Reply' : 'Send Reply Email'}
                            </Button>
                        </div>
                    </form>
                )}
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Contact Message"
                itemName={deletingMessage?.subject}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
