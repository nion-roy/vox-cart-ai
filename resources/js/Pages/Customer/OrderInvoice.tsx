import React, { useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { Button } from '@/components/ui/button';
import { OrderInvoice, type InvoiceOrder } from '@/components/shared/OrderInvoice';

export default function CustomerOrderInvoice({ order }: { order: InvoiceOrder }) {
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        if (params.get('print') === '1') {
            const timer = window.setTimeout(() => {
                window.print();
            }, 250);
            return () => window.clearTimeout(timer);
        }
    }, []);

    return (
        <CustomerLayout title={`Invoice #${order.order_number}`}>
            <div className="space-y-4 print:space-y-0">
                <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                    <Link
                        href={`/orders/${order.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Order Details
                    </Link>

                    <Button type="button" size="sm" onClick={() => window.print()} className="gap-1.5">
                        <Printer className="h-4 w-4" />
                        Print Invoice
                    </Button>
                </div>

                <div className="w-full print:max-w-none print:p-0">
                    <OrderInvoice order={order} />
                </div>
            </div>
        </CustomerLayout>
    );
}
