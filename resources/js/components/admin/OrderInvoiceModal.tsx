import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Printer } from 'lucide-react';
import { FormModal } from '@/components/shared/FormModal';
import { OrderInvoice, type InvoiceOrder } from '@/components/shared/OrderInvoice';
import { Button } from '@/components/ui/button';

const invoiceCache = new Map<number, InvoiceOrder>();

interface OrderInvoiceModalProps {
    orderId: number | null;
    initialOrder?: InvoiceOrder | null;
    onClose: () => void;
}

export function OrderInvoiceModal({ orderId, initialOrder = null, onClose }: OrderInvoiceModalProps) {
    const [order, setOrder] = useState<InvoiceOrder | null>(initialOrder);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        if (orderId !== null) {
            document.body.classList.add('printing-invoice-modal');
        } else {
            document.body.classList.remove('printing-invoice-modal');
        }
        return () => {
            document.body.classList.remove('printing-invoice-modal');
        };
    }, [orderId]);

    useEffect(() => {
        if (orderId === null) {
            return;
        }

        if (initialOrder && initialOrder.id === orderId) {
            invoiceCache.set(orderId, initialOrder);
            setOrder(initialOrder);
            setLoading(false);
            return;
        }

        const cached = invoiceCache.get(orderId);
        if (cached) {
            setOrder(cached);
            setLoading(false);
            return;
        }

        let active = true;
        setLoading(true);
        axios
            .get<{ order: InvoiceOrder }>(`/admin/orders/${orderId}/invoice`, {
                headers: { Accept: 'application/json' },
            })
            .then((res) => {
                if (active && res.data?.order) {
                    invoiceCache.set(orderId, res.data.order);
                    setOrder(res.data.order);
                }
            })
            .catch(() => {
                if (active) {
                    setOrder(null);
                }
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [orderId, initialOrder]);

    return (
        <FormModal
            open={orderId !== null}
            onOpenChange={(open) => !open && onClose()}
            title={order ? `Invoice #${order.order_number}` : 'Order Invoice'}
            maxWidthClass="max-w-3xl"
            headerActions={
                order ? (
                    <Button type="button" size="sm" onClick={() => window.print()}>
                        <Printer />
                        Print Invoice
                    </Button>
                ) : null
            }
        >
            {loading ? (
                <div className="space-y-3 py-6 print:hidden">
                    <div className="h-6 w-48 animate-pulse rounded bg-muted" />
                    <div className="h-32 w-full animate-pulse rounded-xl bg-muted" />
                    <div className="h-24 w-full animate-pulse rounded-xl bg-muted" />
                </div>
            ) : order ? (
                <OrderInvoice order={order} />
            ) : (
                <p className="py-6 text-center text-sm text-muted-foreground print:hidden">
                    Could not load invoice.
                </p>
            )}
        </FormModal>
    );
}
