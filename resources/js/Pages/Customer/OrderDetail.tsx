import React, { useState } from 'react';
import axios from 'axios';
import { Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Clock,
    MapPin,
    Package,
    Truck,
    XCircle,
    CreditCard,
    Receipt,
    Tag,
    Wallet,
    Phone,
    User,
    Hash,
    Download,
    Calendar,
    Printer,
} from 'lucide-react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { OrderStatusBadge } from '@/components/customer/OrderStatusBadge';
import { OrderProgressTracker } from '@/components/customer/OrderProgressTracker';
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
    created_at?: string;
    items: Array<{
        id: number;
        product_name: string;
        variant_name?: string | null;
        unit_price: number;
        quantity: number;
        line_total: number;
    }>;
    addresses?: Array<{
        recipient_name: string;
        phone: string;
        address_line_1: string;
        area?: string | null;
        city: string;
    }>;
    shipment?: {
        courier_name?: string | null;
        tracking_number?: string | null;
        status?: string | null;
    } | null;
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
    const shippingAddress = order.addresses?.[0] ?? null;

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
            <div className="space-y-5">
                {/* Top Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href="/orders"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to My Orders
                    </Link>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/orders/${order.id}/invoice?print=1`}>
                            <Button variant="outline" size="sm" className="gap-1.5">
                                <Printer className="h-4 w-4 text-primary" />
                                Print Invoice
                            </Button>
                        </Link>
                        {canCancel && (
                            <Button variant="destructive" size="sm" onClick={() => setConfirmOpen(true)} className="gap-1.5">
                                <XCircle className="h-4 w-4" />
                                Cancel Order
                            </Button>
                        )}
                    </div>
                </div>

                {/* Order Header & Progress Stepper */}
                <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h1 className="flex items-center gap-1.5 break-all text-lg font-bold text-foreground sm:text-2xl">
                                <Hash className="h-4 w-4 shrink-0 text-primary sm:h-5 sm:w-5" />
                                {order.order_number}
                            </h1>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                                <OrderStatusBadge status={order.status} />
                                <Badge variant="outline" className="gap-1 capitalize">
                                    <CreditCard className="h-3 w-3" />
                                    {order.payment_status} ({order.payment_method})
                                </Badge>
                                {order.created_at && (
                                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                                        <Calendar className="h-3.5 w-3.5" />
                                        {new Date(order.created_at).toLocaleDateString()}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="text-left sm:text-right">
                            <p className="text-xs text-muted-foreground">Grand Total</p>
                            <p className="text-xl font-bold text-primary sm:text-2xl">{formatPrice(order.grand_total)}</p>
                        </div>
                    </div>

                    <OrderProgressTracker status={order.status} />
                </div>

                {/* Balanced 2-Column Content Grid */}
                <div className="grid gap-5 lg:grid-cols-12">
                    {/* Left Column: Items & Status Timeline */}
                    <div className="space-y-5 lg:col-span-8">
                        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-6">
                            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
                                <Package className="h-4 w-4 text-primary" />
                                Order Items ({order.items.length})
                            </h2>
                            <div className="divide-y divide-border text-sm">
                                {order.items.map((item) => (
                                    <div key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                <Package className="h-4 w-4" />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="wrap-break-word font-semibold text-foreground">{item.product_name}</p>
                                                {item.variant_name && (
                                                    <p className="text-xs text-muted-foreground">{item.variant_name}</p>
                                                )}
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    {formatPrice(item.unit_price)} × {item.quantity}
                                                </p>
                                            </div>
                                        </div>
                                        <span className="shrink-0 font-bold text-foreground">{formatPrice(item.line_total)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-6">
                            <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-foreground">
                                <Clock className="h-4 w-4 text-primary" />
                                Status Timeline
                            </h2>
                            <div className="space-y-3 text-sm">
                                {order.status_histories.map((h, idx) => (
                                    <div
                                        key={idx}
                                        className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-primary pl-4"
                                    >
                                        <div>
                                            <p className="font-semibold capitalize text-foreground">{h.to_status}</p>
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

                    {/* Right Column: Payment Summary, Delivery Address & Courier */}
                    <div className="space-y-5 lg:col-span-4">
                        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-5">
                            <h2 className="mb-3.5 flex items-center gap-2 text-sm font-semibold text-foreground">
                                <Wallet className="h-4 w-4 text-primary" />
                                Payment Summary
                            </h2>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                        <Receipt className="h-3.5 w-3.5" />
                                        Subtotal
                                    </span>
                                    <span className="font-medium">{formatPrice(order.subtotal)}</span>
                                </div>
                                {Number(order.discount_amount) > 0 && (
                                    <div className="flex justify-between text-emerald-600">
                                        <span className="flex items-center gap-1.5">
                                            <Tag className="h-3.5 w-3.5" />
                                            Discount
                                        </span>
                                        <span className="font-medium">-{formatPrice(order.discount_amount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <span className="flex items-center gap-1.5 text-muted-foreground">
                                        <Truck className="h-3.5 w-3.5" />
                                        Shipping
                                    </span>
                                    <span className="font-medium">{formatPrice(order.shipping_charge)}</span>
                                </div>
                                <div className="flex justify-between border-t border-border pt-2.5 text-base font-bold">
                                    <span>Grand Total</span>
                                    <span className="text-primary">{formatPrice(order.grand_total)}</span>
                                </div>
                            </div>
                        </div>

                        {shippingAddress && (
                            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-5">
                                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <MapPin className="h-4 w-4 text-primary" />
                                    Delivery Address
                                </h2>
                                <div className="space-y-1.5 text-xs">
                                    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                                        {shippingAddress.recipient_name}
                                    </p>
                                    <p className="flex items-center gap-1.5 text-muted-foreground">
                                        <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                        {shippingAddress.phone}
                                    </p>
                                    <p className="flex items-start gap-1.5 text-muted-foreground">
                                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                        <span>
                                            {shippingAddress.address_line_1}
                                            {shippingAddress.area ? `, ${shippingAddress.area}` : ''}, {shippingAddress.city}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        )}

                        {order.shipment && (
                            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-5">
                                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                                    <Truck className="h-4 w-4 text-primary" />
                                    Courier &amp; Tracking
                                </h2>
                                <p className="text-sm font-semibold text-foreground">
                                    {order.shipment.courier_name || 'Assigned Courier'}
                                </p>
                                {order.shipment.tracking_number && (
                                    <p className="mt-1 font-mono text-xs text-primary">
                                        Tracking #: {order.shipment.tracking_number}
                                    </p>
                                )}
                                {order.shipment.status && (
                                    <Badge variant="secondary" className="mt-2 gap-1 capitalize">
                                        <Truck className="h-3 w-3" />
                                        {order.shipment.status}
                                    </Badge>
                                )}
                            </div>
                        )}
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
