import React, { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Check, CheckCircle2, Clock, Filter, MessageSquareReply, RotateCcw, Star, Trash2, X } from 'lucide-react';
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

interface AdminReviewRow {
    id: number;
    rating: number;
    title: string | null;
    comment: string;
    admin_reply: string | null;
    is_approved: boolean;
    is_verified_purchase: boolean;
    created_at: string;
    product?: { id: number; name: string; slug: string } | null;
    user?: { id: number; name: string; phone: string | null } | null;
}

interface ReviewsProps {
    reviews: LaravelPaginator<AdminReviewRow>;
    filters?: {
        search?: string;
        status?: string;
        per_page?: number;
    };
}

export default function Reviews({ reviews, filters = {} }: ReviewsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [replyOpen, setReplyOpen] = useState(false);
    const [replyingReview, setReplyingReview] = useState<AdminReviewRow | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deletingReview, setDeletingReview] = useState<AdminReviewRow | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<{
        admin_reply: string;
    }>({
        admin_reply: '',
    });

    const openReplyModal = (review: AdminReviewRow) => {
        setReplyingReview(review);
        clearErrors();
        setData('admin_reply', review.admin_reply ?? '');
        setReplyOpen(true);
    };

    const closeReplyModal = () => {
        setReplyOpen(false);
        setReplyingReview(null);
        reset();
    };

    const submitReply = (e: React.FormEvent) => {
        e.preventDefault();
        if (!replyingReview) return;
        post(`/admin/reviews/${replyingReview.id}/reply`, {
            preserveScroll: true,
            onSuccess: () => closeReplyModal(),
        });
    };

    const confirmDelete = () => {
        if (!deletingReview) return;
        setDeleteProcessing(true);
        router.delete(`/admin/reviews/${deletingReview.id}`, {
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
            '/admin/reviews',
            {
                search: search || undefined,
                status: status || undefined,
                per_page: reviews?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        router.get('/admin/reviews');
    };

    const currentPage = reviews.current_page ?? 1;
    const perPage = reviews.per_page ?? 10;

    return (
        <AdminLayout
            title="Product Reviews"
            subtitle="Approve pending customer reviews and post official store replies"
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
                            placeholder="Search reviews by product, customer, or comment..."
                            perPage={perPage}
                        />
                        <div className="w-full sm:w-44">
                            <SearchableSelect
                                value={status}
                                onChange={setStatus}
                                placeholder="All Statuses"
                                allowClear
                                options={[
                                    { value: 'pending', label: 'Pending Approval' },
                                    { value: 'approved', label: 'Approved' },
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
                                <th className="px-4 py-3">Product</th>
                                <th className="px-4 py-3">Customer</th>
                                <th className="px-4 py-3 text-center">Rating</th>
                                <th className="px-4 py-3">Review &amp; Reply</th>
                                <th className="px-4 py-3 text-center">Status</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-700">
                            {reviews.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="py-12 text-center text-slate-400">
                                        <Star size={32} className="mx-auto mb-2 text-slate-300" />
                                        No reviews found.
                                    </td>
                                </tr>
                            ) : (
                                reviews.data.map((rev, idx) => (
                                    <tr key={rev.id} className="transition-colors hover:bg-slate-50/80">
                                        <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                            {(currentPage - 1) * perPage + idx + 1}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="font-semibold text-slate-900">
                                                {rev.product?.name ?? 'Product'}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="font-medium text-slate-900">
                                                {rev.user?.name ?? 'Customer'}
                                            </div>
                                            {rev.user?.phone && (
                                                <div className="font-mono text-[11px] text-slate-500">
                                                    {rev.user.phone}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                                                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                                {rev.rating}/5
                                            </span>
                                        </td>
                                        <td className="max-w-sm px-4 py-3">
                                            {rev.title && (
                                                <p className="font-semibold text-slate-900">{rev.title}</p>
                                            )}
                                            <p className="line-clamp-2 text-slate-600">{rev.comment}</p>
                                            {rev.admin_reply && (
                                                <div className="mt-1.5 rounded-md border border-indigo-100 bg-indigo-50/60 px-2.5 py-1.5 text-[11px] text-slate-700">
                                                    <span className="font-semibold text-primary">Store Reply:</span>{' '}
                                                    {rev.admin_reply}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <Badge variant={rev.is_approved ? 'success' : 'secondary'}>
                                                {rev.is_approved ? 'Approved' : 'Pending'}
                                            </Badge>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant={rev.is_approved ? 'outline' : 'default'}
                                                    onClick={() =>
                                                        router.patch(
                                                            `/admin/reviews/${rev.id}/toggle`,
                                                            {},
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                    title={rev.is_approved ? 'Set Pending' : 'Approve Review'}
                                                >
                                                    {rev.is_approved ? <Clock /> : <CheckCircle2 />}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    onClick={() => openReplyModal(rev)}
                                                    title="Reply to Review"
                                                >
                                                    <MessageSquareReply />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="destructive"
                                                    onClick={() => {
                                                        setDeletingReview(rev);
                                                        setDeleteOpen(true);
                                                    }}
                                                    title="Delete Review"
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

                <Pagination pagination={reviews} />
            </Card>

            <FormModal
                open={replyOpen}
                onOpenChange={(open) => !open && closeReplyModal()}
                title={`Reply to ${replyingReview?.user?.name ?? 'Customer'}`}
            >
                <form onSubmit={submitReply} className="space-y-4">
                    {replyingReview && (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                            <div className="font-semibold text-slate-900">
                                {replyingReview.product?.name ?? 'Product'} ({replyingReview.rating}/5)
                            </div>
                            {replyingReview.title && (
                                <div className="mt-1 font-medium text-slate-800">{replyingReview.title}</div>
                            )}
                            <p className="mt-1 text-slate-600">{replyingReview.comment}</p>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label className="block" required>
                            Store Reply
                        </Label>
                        <Textarea
                            rows={4}
                            value={data.admin_reply}
                            onChange={(e) => setData('admin_reply', e.target.value)}
                            placeholder="Write your official reply to this customer..."
                            error={errors.admin_reply}
                            required
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={closeReplyModal}>
                            <X />
                            Cancel
                        </Button>
                        <Button type="submit" loading={processing}>
                            <Check />
                            Save Reply &amp; Approve
                        </Button>
                    </div>
                </form>
            </FormModal>

            <ConfirmDeleteModal
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                title="Delete Review"
                itemName={deletingReview?.product?.name ?? 'this review'}
                loading={deleteProcessing}
                onConfirm={confirmDelete}
            />
        </AdminLayout>
    );
}
