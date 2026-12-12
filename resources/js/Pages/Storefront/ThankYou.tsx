import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Printer } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { OrderInvoice, type InvoiceOrder } from '@/components/shared/OrderInvoice';
import type { PageProps } from '@/types';

export default function ThankYou({ order }: { order: InvoiceOrder }) {
    const { auth } = usePage<PageProps>().props;

    return (
        <AppLayout title={`Invoice · ${order.order_number}`}>
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8 print:max-w-none print:p-0">
                <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center print:hidden">
                    <div className="flex items-center gap-2.5 text-sm text-slate-700">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <span>
                            Order <strong className="font-mono text-slate-900">{order.order_number}</strong> confirmed.
                        </span>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" />
                        Print Invoice
                    </Button>
                </div>

                <OrderInvoice order={order} />

                <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
                    {auth.user && (
                        <Link href={`/orders/${order.id}`}>
                            <Button variant="outline">Track Order</Button>
                        </Link>
                    )}
                    <Link href="/products">
                        <Button className="gap-2">
                            Continue Shopping <ArrowRight className="h-4 w-4" />
                        </Button>
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
