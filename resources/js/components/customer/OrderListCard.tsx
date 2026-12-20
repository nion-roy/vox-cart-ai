import React from 'react';
import { Link } from '@inertiajs/react';
import { Package, Calendar, CreditCard, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { OrderStatusBadge } from '@/components/customer/OrderStatusBadge';
import { formatPrice } from '@/lib/utils';

export interface CustomerOrderSummary {
    id: number;
    order_number: string;
    status: string;
    payment_status: string;
    payment_method?: string;
    grand_total: number;
    created_at: string;
}

export function OrderListCard({ order }: { order: CustomerOrderSummary }) {
    return (
        <Link
            href={`/orders/${order.id}`}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-sm sm:flex-row sm:items-center sm:p-5"
        >
            <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Package className="h-5 w-5" />
                </div>
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-foreground group-hover:text-primary">{order.order_number}</p>
                        <OrderStatusBadge status={order.status} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {new Date(order.created_at).toLocaleDateString()}
                        </span>
                        <Badge
                            variant={order.payment_status === 'paid' ? 'success' : 'outline'}
                            className="gap-1 text-[11px] capitalize"
                        >
                            <CreditCard className="h-3 w-3" />
                            {order.payment_status}
                        </Badge>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                <div className="text-left sm:text-right">
                    <p className="text-[11px] text-muted-foreground">Total Amount</p>
                    <p className="text-base font-bold text-foreground">{formatPrice(order.grand_total)}</p>
                </div>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <ChevronRight className="h-4 w-4" />
                </span>
            </div>
        </Link>
    );
}
