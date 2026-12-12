import React from 'react';
import { Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { OrderInvoice, type InvoiceOrder } from '@/components/shared/OrderInvoice';

export default function AdminOrderInvoice({ order }: { order: InvoiceOrder }) {
    return (
        <AdminLayout
            title={`Invoice #${order.order_number}`}
            subtitle={`Order placed by ${order.customer_name}`}
            headerActions={
                <div className="flex items-center gap-2 print:hidden">
                    <Link href="/admin/orders">
                        <Button variant="outline" size="sm">
                            <ArrowLeft className="h-4 w-4" />
                            Back to Orders
                        </Button>
                    </Link>
                    <Button type="button" size="sm" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" />
                        Print Invoice
                    </Button>
                </div>
            }
        >
            <div className="mx-auto max-w-3xl print:max-w-none print:p-0">
                <OrderInvoice order={order} />
            </div>
        </AdminLayout>
    );
}
