import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { CheckCircle2, MessageSquareReply, Star, Trash2 } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';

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

export default function Reviews({
    reviews,
    filters = {},
}: {
    reviews: LaravelPaginator<AdminReviewRow>;
    filters?: { status?: string };
}) {
    const [replyingId, setReplyingId] = useState<number | null>(null);
    const [replyText, setReplyText] = useState('');

    const submitReply = (reviewId: number) => {
        if (!replyText.trim()) return;
        router.post(
            `/admin/reviews/${reviewId}/reply`,
            { admin_reply: replyText },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReplyingId(null);
                    setReplyText('');
                },
            }
        );
    };

    return (
        <AdminLayout
            title="Product Reviews"
            subtitle="Approve pending customer reviews and post official store replies"
        >
            <div className="space-y-4">
                <div className="flex gap-2">
                    {[
                        { key: '', label: 'All Reviews' },
                        { key: 'pending', label: 'Pending Approval' },
                        { key: 'approved', label: 'Approved' },
                    ].map((t) => (
                        <Button
                            key={t.key || 'all'}
                            type="button"
                            size="sm"
                            variant={(filters.status ?? '') === t.key ? 'default' : 'outline'}
                            onClick={() =>
                                router.get('/admin/reviews', t.key ? { status: t.key } : {}, { preserveState: true })
                            }
                        >
                            {t.label}
                        </Button>
                    ))}
                </div>

                <Card className="overflow-hidden p-0">
                    <div className="divide-y divide-slate-100">
                        {reviews.data.length === 0 ? (
                            <div className="py-12 text-center text-sm text-slate-400">
                                No reviews found.
                            </div>
                        ) : (
                            reviews.data.map((rev) => (
                                <div key={rev.id} className="space-y-3 p-4 sm:p-5">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-semibold text-slate-900">
                                                    {rev.product?.name ?? 'Product'}
                                                </span>
                                                <Badge variant={rev.is_approved ? 'success' : 'secondary'}>
                                                    {rev.is_approved ? 'Approved' : 'Pending'}
                                                </Badge>
                                                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-amber-600">
                                                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                                    {rev.rating}/5
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500">
                                                By <strong className="text-slate-700">{rev.user?.name ?? 'Customer'}</strong>
                                                {rev.user?.phone ? ` (${rev.user.phone})` : ''}
                                            </p>
                                            {rev.title && <p className="text-sm font-semibold text-slate-800">{rev.title}</p>}
                                            <p className="text-sm text-slate-700">{rev.comment}</p>
                                            {rev.admin_reply && (
                                                <div className="mt-2 rounded-lg border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs text-slate-700">
                                                    <span className="font-semibold text-primary">Store Reply:</span> {rev.admin_reply}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={rev.is_approved ? 'outline' : 'default'}
                                                onClick={() =>
                                                    router.patch(`/admin/reviews/${rev.id}/toggle`, {}, { preserveScroll: true })
                                                }
                                            >
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                {rev.is_approved ? 'Set Pending' : 'Approve'}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => {
                                                    setReplyingId(replyingId === rev.id ? null : rev.id);
                                                    setReplyText(rev.admin_reply ?? '');
                                                }}
                                            >
                                                <MessageSquareReply className="h-3.5 w-3.5" />
                                                Reply
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                className="text-destructive hover:bg-destructive/10"
                                                onClick={() =>
                                                    router.delete(`/admin/reviews/${rev.id}`, { preserveScroll: true })
                                                }
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>

                                    {replyingId === rev.id && (
                                        <div className="space-y-2 rounded-xl border border-border bg-slate-50 p-3">
                                            <Textarea
                                                rows={2}
                                                value={replyText}
                                                onChange={(e) => setReplyText(e.target.value)}
                                                placeholder="Write your official reply to this customer..."
                                            />
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() => setReplyingId(null)}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    onClick={() => submitReply(rev.id)}
                                                >
                                                    Save Reply &amp; Approve
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                    <Pagination pagination={reviews} />
                </Card>
            </div>
        </AdminLayout>
    );
}
