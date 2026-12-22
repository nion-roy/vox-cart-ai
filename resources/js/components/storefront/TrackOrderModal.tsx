import React, { useState } from 'react';
import { CheckCircle2, Clock, FileText, MapPin, Phone, RotateCcw, Search, Truck, XCircle } from 'lucide-react';
import { BaseModal } from '@/components/shared/BaseModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatPrice } from '@/lib/utils';
import { extractApiError } from '@/services/apiClient';
import { orderApi } from '@/services/orderApi';
import type { Order } from '@/types';

interface TrackOrderModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const PROGRESS_STEPS = [
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'processing', label: 'Processing' },
    { key: 'packed', label: 'Packed' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'delivered', label: 'Delivered' },
];

const STATUS_INDEX: Record<string, number> = {
    pending: 0,
    on_hold: 0,
    confirmed: 1,
    processing: 2,
    packed: 3,
    shipped: 4,
    out_for_delivery: 4,
    delivered: 5,
};

export function TrackOrderModal({ open, onOpenChange }: TrackOrderModalProps) {
    const [orderNumber, setOrderNumber] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [order, setOrder] = useState<Order | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!orderNumber.trim() || !phone.trim()) return;

        setLoading(true);
        setError(null);
        try {
            const found = await orderApi.track(orderNumber.trim(), phone.trim());
            setOrder(found);
        } catch (err: unknown) {
            setOrder(null);
            setError(extractApiError(err, 'Could not find a matching order.'));
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setOrderNumber('');
        setPhone('');
        setError(null);
        setOrder(null);
    };

    const handleClose = (nextOpen: boolean) => {
        if (!nextOpen) {
            setError(null);
        }
        onOpenChange(nextOpen);
    };

    const isCancelledOrReturned = order ? ['cancelled', 'returned', 'refunded'].includes(order.status) : false;
    const currentStepIdx = order ? (STATUS_INDEX[order.status] ?? 0) : 0;

    return (
        <BaseModal
            open={open}
            onOpenChange={handleClose}
            title={order ? `Order #${order.order_number}` : 'Track Your Order'}
            description={
                order
                    ? `Placed ${new Date(order.created_at).toLocaleString()} · ${order.payment_method.toUpperCase()} (${order.payment_status})`
                    : 'Enter your invoice / order number and phone number to check live order status.'
            }
            maxWidthClass="max-w-2xl"
        >
            {!order ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="track-order-number" required>
                                Invoice / Order Number
                            </Label>
                            <Input
                                id="track-order-number"
                                value={orderNumber}
                                onChange={(e) => setOrderNumber(e.target.value)}
                                placeholder="e.g. VX-20261215-5TIVK7"
                                leftIcon={FileText}
                                required
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="track-order-phone" required>
                                Phone Number
                            </Label>
                            <Input
                                id="track-order-phone"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                placeholder="e.g. 01700000000"
                                leftIcon={Phone}
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                            <XCircle className="h-4 w-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        {(orderNumber || phone || error) && (
                            <Button type="button" variant="outline" onClick={handleReset} className="w-full sm:w-auto">
                                <RotateCcw className="h-4 w-4" />
                                Reset
                            </Button>
                        )}
                        <Button type="submit" loading={loading} className="w-full sm:w-auto">
                            <Search className="h-4 w-4" />
                            Track Order
                        </Button>
                    </div>
                </form>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 p-3.5">
                        <div>
                            <p className="font-mono text-sm font-bold text-foreground">#{order.order_number}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Placed {new Date(order.created_at).toLocaleString()} · {order.payment_method.toUpperCase()} ({order.payment_status})
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant={isCancelledOrReturned ? 'destructive' : order.status === 'delivered' ? 'success' : 'default'}>
                                {order.status.replace(/_/g, ' ').toUpperCase()}
                            </Badge>
                            <span className="font-mono text-sm font-bold text-primary">
                                {formatPrice(order.grand_total)}
                            </span>
                        </div>
                    </div>

                    {!isCancelledOrReturned && (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                            {PROGRESS_STEPS.map((step, idx) => {
                                const done = idx <= currentStepIdx;
                                return (
                                    <div
                                        key={step.key}
                                        className={`flex flex-col items-center rounded-xl border p-2 text-center ${
                                            done
                                                ? 'border-primary/40 bg-primary/5 text-primary'
                                                : 'border-border bg-background text-muted-foreground'
                                        }`}
                                    >
                                        {done ? (
                                            <CheckCircle2 className="h-4 w-4" />
                                        ) : (
                                            <Clock className="h-4 w-4 opacity-50" />
                                        )}
                                        <span className="mt-1 text-[11px] font-semibold">{step.label}</span>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {order.shipment && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-indigo-950">
                            <span className="flex items-center gap-1.5 font-semibold">
                                <Truck className="h-4 w-4 text-indigo-600" />
                                Courier: {order.shipment.courier_name}
                            </span>
                            <span className="font-mono font-semibold">
                                Tracking: {order.shipment.tracking_number || 'Pending'}
                            </span>
                        </div>
                    )}

                    <div className="rounded-xl border border-border bg-background p-4">
                        <p className="mb-3.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
                            <MapPin className="h-4 w-4 text-primary" />
                            Order Timeline
                        </p>
                        {order.status_histories && order.status_histories.length > 0 ? (
                            <ol className="relative ml-2 space-y-4 border-l-2 border-primary/25 pl-5">
                                {order.status_histories.map((h, idx) => (
                                    <li key={h.id} className="relative">
                                        <span
                                            className={`absolute -left-[27px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-background ${
                                                idx === 0
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-primary/20 text-primary'
                                            }`}
                                        >
                                            <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                        </span>
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div>
                                                <p className="text-xs font-bold text-foreground">
                                                    {h.to_status.replace(/_/g, ' ').toUpperCase()}
                                                </p>
                                                {h.note && (
                                                    <p className="mt-0.5 text-xs text-muted-foreground">{h.note}</p>
                                                )}
                                            </div>
                                            <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                                                {new Date(h.created_at).toLocaleString()}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <div className="flex items-center justify-between rounded-lg border border-dashed border-border px-3 py-2.5 text-xs text-muted-foreground">
                                <span>Order placed ({order.status.replace(/_/g, ' ').toUpperCase()})</span>
                                <span>{new Date(order.created_at).toLocaleString()}</span>
                            </div>
                        )}
                    </div>
                    <div className="flex justify-end pt-1">
                        <Button type="button" variant="outline" onClick={handleReset} className="w-full sm:w-auto">
                            <RotateCcw className="h-4 w-4" />
                            Track Another Order
                        </Button>
                    </div>
                </div>
            )}
        </BaseModal>
    );
}
