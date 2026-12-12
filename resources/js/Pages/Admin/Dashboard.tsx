import React from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/utils';

interface DashboardProps {
    stats: {
        total_sales: number;
        total_orders: number;
        pending_orders: number;
        completed_orders: number;
        cancelled_orders: number;
        total_customers: number;
        total_products: number;
        low_stock_products: number;
    };
    recent_orders: Array<{
        id: number;
        order_number: string;
        customer_name: string;
        status: string;
        payment_status: string;
        grand_total: number;
        created_at: string;
    }>;
    top_products: Array<{
        id: number;
        name: string;
        sku: string;
        price: number;
        sales_count: number;
    }>;
    ai_summary: {
        total_actions: number;
        provider_calls: number;
    };
}

export default function Dashboard({ stats, recent_orders, top_products, ai_summary }: DashboardProps) {
    const cards = [
        { label: 'Total Sales', value: formatPrice(stats.total_sales) },
        { label: 'Total Orders', value: stats.total_orders },
        { label: 'Pending Orders', value: stats.pending_orders },
        { label: 'Completed Orders', value: stats.completed_orders },
        { label: 'Customers', value: stats.total_customers },
        { label: 'Active Products', value: stats.total_products },
        { label: 'Low Stock Alerts', value: stats.low_stock_products },
        { label: 'Voice AI Actions', value: ai_summary.total_actions },
    ];

    return (
        <AdminLayout title="Dashboard">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((c) => (
                    <Card key={c.label}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground">{c.label}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-2xl font-bold text-foreground">{c.value}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Recent Orders</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {recent_orders.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No orders placed yet.</p>
                        ) : (
                            recent_orders.map((order) => (
                                <div key={order.id} className="flex items-center justify-between border-b border-border pb-2 text-sm last:border-0">
                                    <div>
                                        <p className="font-medium">{order.order_number}</p>
                                        <p className="text-xs text-muted-foreground">{order.customer_name}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge variant="secondary">{order.status}</Badge>
                                        <span className="font-semibold">{formatPrice(order.grand_total)}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Top-Selling Products</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {top_products.map((p) => (
                            <div key={p.id} className="flex items-center justify-between border-b border-border pb-2 text-sm last:border-0">
                                <div>
                                    <p className="font-medium">{p.name}</p>
                                    <p className="text-xs text-muted-foreground">SKU: {p.sku}</p>
                                </div>
                                <span className="font-semibold">{p.sales_count} sold</span>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
