import React, { useState } from 'react';
import axios from 'axios';
import { router } from '@inertiajs/react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { useToast } from '@/components/shared/ToastProvider';
import { formatPrice } from '@/lib/utils';

interface OrderDetailData {
    id: number;
    order_number: string;
    status: string;
    payment_status: string;
    payment_method: string;
    subtotal: number;
    discount_amount: number;
    shipping_charge: number;
    grand_total: number;
    items: Array<{
        id: number;
        product_name: string;
        variant_name?: string | null;
        unit_price: number;
        quantity: number;
        line_total: number;
    }>;
    status_histories: Array<{
        to_status: string;
        note?: string | null;
        created_at: string;
    }>;
}

export default function OrderDetail({ order }: { order: OrderDetailData }) {
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);
    const { toast } = useToast();

    const canCancel = ['pending', 'confirmed'].includes(order.status);

    const handleCancel = async () => {
        setCancelling(true);
        try {
            await axios.post(`/api/v1/orders/${order.id}/cancel`);
            toast('Order cancelled', 'Your order has been cancelled and stock restored.', 'info');
            setConfirmOpen(false);
            router.reload();
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message ?? 'Could not cancel order.' : 'Cancel failed.';
            toast('Error', msg, 'error');
        } finally {
            setCancelling(false);
        }
    };

    return (
        <CustomerLayout title={`Order ${order.order_number}`}>
            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-6">
                    <div>
                        <h1 className="text-xl font-bold text-foreground">{order.order_number}</h1>
                        <div className="mt-2 flex gap-2">
                            <Badge>{order.status}</Badge>
                            <Badge variant="outline">Payment: {order.payment_status} ({order.payment_method})</Badge>
                        </div>
                    </div>
                    {canCancel && (
                        <Button variant="destructive" size="sm" onClick={() => setConfirmOpen(true)}>
                            Cancel Order
                        </Button>
                    )}
                </div>

                <div className="rounded-2xl border border-border bg-card p-6">
                    <h2 className="mb-4 text-base font-semibold">Items</h2>
                    <div className="divide-y divide-border text-sm">
                        {order.items.map((item) => (
                            <div key={item.id} className="flex justify-between py-3">
                                <div>
                                    <p className="font-medium">{item.product_name}</p>
                                    {item.variant_name && <p className="text-xs text-muted-foreground">{item.variant_name}</p>}
                                    <p className="text-xs text-muted-foreground">
                                        {formatPrice(item.unit_price)} × {item.quantity}
                                    </p>
                                </div>
                                <span className="font-semibold">{formatPrice(item.line_total)}</span>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 space-y-1 border-t border-border pt-4 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Subtotal</span>
                            <span>{formatPrice(order.subtotal)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Shipping</span>
                            <span>{formatPrice(order.shipping_charge)}</span>
                        </div>
                        <div className="flex justify-between text-base font-bold">
                            <span>Grand Total</span>
                            <span>{formatPrice(order.grand_total)}</span>
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6">
                    <h2 className="mb-4 text-base font-semibold">Status Timeline</h2>
                    <div className="space-y-3 text-sm">
                        {order.status_histories.map((h, idx) => (
                            <div key={idx} className="flex items-center justify-between border-l-2 border-primary pl-4">
                                <div>
                                    <p className="font-medium capitalize">{h.to_status}</p>
                                    {h.note && <p className="text-xs text-muted-foreground">{h.note}</p>}
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    {new Date(h.created_at).toLocaleString()}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <ConfirmationDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title="Cancel this order?"
                description="This action will cancel your order and release the reserved inventory."
                confirmLabel="Yes, Cancel Order"
                variant="destructive"
                loading={cancelling}
                onConfirm={handleCancel}
            />
        </CustomerLayout>
    );
}
