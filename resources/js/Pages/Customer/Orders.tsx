import React from 'react';
import { Link } from '@inertiajs/react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatPrice } from '@/lib/utils';

interface OrderSummary {
    id: number;
    order_number: string;
    status: string;
    payment_status: string;
    grand_total: number;
    created_at: string;
}

export default function Orders({ orders }: { orders: { data: OrderSummary[] } }) {
    return (
        <CustomerLayout title="My Orders">
            <h1 className="mb-5 text-2xl font-bold text-foreground">Order History</h1>
            {orders.data.length === 0 ? (
                <EmptyState
                    title="No orders yet"
                    description="Once you place an order, you can track its status and timeline here."
                    actionLabel="Start Shopping"
                    onAction={() => (window.location.href = '/products')}
                />
            ) : (
                <div className="space-y-3">
                    {orders.data.map((order) => (
                        <Link
                            key={order.id}
                            href={`/orders/${order.id}`}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40"
                        >
                            <div>
                                <p className="font-semibold text-foreground">{order.order_number}</p>
                                <p className="text-xs text-muted-foreground">
                                    Placed on {new Date(order.created_at).toLocaleDateString()}
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <Badge variant={order.status === 'cancelled' ? 'destructive' : 'secondary'}>
                                    {order.status}
                                </Badge>
                                <Badge variant={order.payment_status === 'paid' ? 'success' : 'outline'}>
                                    {order.payment_status}
                                </Badge>
                                <span className="font-bold text-foreground">{formatPrice(order.grand_total)}</span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </CustomerLayout>
    );
}
