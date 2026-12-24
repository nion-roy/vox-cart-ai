import React, { useEffect } from 'react';
import { Link, router } from '@inertiajs/react';
import {
    ArrowUpRight,
    Bot,
    Boxes,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    PackageCheck,
    PhoneCall,
    Plus,
    RefreshCw,
    RotateCcw,
    ShoppingBag,
    ShoppingCart,
    Star,
    Ticket,
    Truck,
    UserPlus,
    Users,
    Wallet,
    type LucideIcon,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';

interface DashboardProps {
    stats: {
        total_sales: number;
        today_sales: number;
        paid_sales: number;
        unpaid_sales: number;
        pending_valuation: number;
        processing_valuation: number;
        shipped_valuation: number;
        delivered_valuation: number;
        cancelled_valuation: number;
        total_discounts: number;
        total_orders: number;
        today_orders: number;
        paid_orders: number;
        unpaid_orders: number;
        cod_orders: number;
        discounted_orders: number;
        pending_orders: number;
        confirmed_orders: number;
        processing_orders: number;
        shipped_orders: number;
        completed_orders: number;
        cancelled_orders: number;
        refunded_orders: number;
        followup_orders: number;
        total_customers: number;
        repeat_customers: number;
        total_products: number;
        active_products: number;
        low_stock_products: number;
        out_of_stock_products: number;
        pending_leads: number;
        leads_potential: number;
        converted_leads: number;
        total_reviews: number;
        pending_reviews: number;
        avg_rating: number;
        verified_reviews: number;
        unread_messages: number;
        active_coupons: number;
    };
    recent_orders: Array<{
        id: number;
        order_number: string;
        customer_name: string;
        customer_phone?: string | null;
        status: string;
        payment_status: string;
        payment_method?: string | null;
        grand_total: number;
        created_at: string;
    }>;
    top_products: Array<{
        id: number;
        name: string;
        slug: string;
        sku: string;
        price: number;
        sale_price?: number | null;
        sales_count: number;
    }>;
    ai_summary: {
        total_actions: number;
        provider_calls: number;
    };
    generated_at?: string;
}

const statusTone: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200/80',
    confirmed: 'bg-blue-50 text-blue-700 border-blue-200/80',
    processing: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    shipped: 'bg-purple-50 text-purple-700 border-purple-200/80',
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200/80',
};

export default function Dashboard({
    stats,
    recent_orders,
    top_products,
    ai_summary,
    generated_at,
}: DashboardProps) {
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const reloadLive = () => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['stats', 'recent_orders', 'top_products', 'ai_summary', 'generated_at'],
                });
            }
        };

        const interval = window.setInterval(reloadLive, 30_000);
        document.addEventListener('visibilitychange', reloadLive);

        return () => {
            window.clearInterval(interval);
            document.removeEventListener('visibilitychange', reloadLive);
        };
    }, []);
    const validOrders = Math.max(0, stats.total_orders - stats.cancelled_orders - stats.refunded_orders);
    const avgOrderValue = validOrders > 0 ? stats.total_sales / validOrders : 0;
    const collectionRate = stats.total_sales > 0 ? Math.round((stats.paid_sales / stats.total_sales) * 100) : 0;
    const deliveryRate = validOrders > 0 ? Math.round((stats.completed_orders / validOrders) * 100) : 0;
    const cancelRate = stats.total_orders > 0 ? Math.round(((stats.cancelled_orders + stats.refunded_orders) / stats.total_orders) * 100) : 0;
    const confirmedAndProcessing = stats.confirmed_orders + stats.processing_orders;

    const primaryKpis: Array<{
        title: string;
        value: string | number;
        meta: string;
        href: string;
        icon: LucideIcon;
    }> = [
        {
            title: 'Total Sales',
            value: formatPrice(stats.total_sales),
            meta: `Today ${formatPrice(stats.today_sales)} · Avg ${formatPrice(avgOrderValue)}`,
            href: '/admin/orders',
            icon: DollarSign,
        },
        {
            title: 'Paid Revenue',
            value: formatPrice(stats.paid_sales),
            meta: `${stats.paid_orders} paid · ${collectionRate}% collected`,
            href: '/admin/payments',
            icon: Wallet,
        },
        {
            title: 'Total Orders',
            value: stats.total_orders.toLocaleString(),
            meta: `${stats.today_orders} today · ${deliveryRate}% delivered`,
            href: '/admin/orders',
            icon: ShoppingCart,
        },
        {
            title: 'Customers',
            value: stats.total_customers.toLocaleString(),
            meta: `${stats.repeat_customers} repeat · ${stats.total_products} products`,
            href: '/admin/customers',
            icon: Users,
        },
    ];

    const orderTiles: Array<{
        title: string;
        value: string | number;
        meta: string;
        href: string;
        icon: LucideIcon;
        dot: string;
    }> = [
        {
            title: 'Pending',
            value: stats.pending_orders,
            meta: formatPrice(stats.pending_valuation),
            href: '/admin/orders?status=pending',
            icon: Clock,
            dot: stats.pending_orders > 0 ? 'bg-amber-500' : 'bg-slate-300',
        },
        {
            title: 'Confirmed & Packing',
            value: confirmedAndProcessing,
            meta: `${stats.confirmed_orders} conf · ${stats.processing_orders} pack`,
            href: '/admin/orders?status=confirmed',
            icon: PackageCheck,
            dot: 'bg-indigo-500',
        },
        {
            title: 'In Transit',
            value: stats.shipped_orders,
            meta: formatPrice(stats.shipped_valuation),
            href: '/admin/orders?status=shipped',
            icon: Truck,
            dot: 'bg-sky-500',
        },
        {
            title: 'Delivered',
            value: stats.completed_orders,
            meta: formatPrice(stats.delivered_valuation),
            href: '/admin/orders?status=delivered',
            icon: CheckCircle2,
            dot: 'bg-emerald-500',
        },
        {
            title: 'Cancelled / Refund',
            value: stats.cancelled_orders + stats.refunded_orders,
            meta: `${cancelRate}% · ${formatPrice(stats.cancelled_valuation)}`,
            href: '/admin/orders?status=cancelled',
            icon: RotateCcw,
            dot: 'bg-rose-400',
        },
        {
            title: 'COD & Unpaid',
            value: formatPrice(stats.unpaid_sales),
            meta: `${stats.unpaid_orders} unpaid · ${stats.cod_orders} COD`,
            href: '/admin/orders?payment_status=unpaid',
            icon: CreditCard,
            dot: stats.unpaid_orders > 0 ? 'bg-amber-500' : 'bg-slate-300',
        },
    ];

    const operationsTiles: Array<{
        title: string;
        value: string | number;
        meta: string;
        href: string;
        icon: LucideIcon;
        highlight?: boolean;
    }> = [
        {
            title: 'Marketing Leads',
            value: stats.pending_leads,
            meta: `${formatPrice(stats.leads_potential)} · ${stats.converted_leads} conv`,
            href: '/admin/leads',
            icon: UserPlus,
            highlight: stats.pending_leads > 0,
        },
        {
            title: 'Follow-ups & Inbox',
            value: stats.followup_orders + stats.unread_messages,
            meta: `${stats.followup_orders} follow · ${stats.unread_messages} msg`,
            href: '/admin/website/contact-messages',
            icon: PhoneCall,
            highlight: stats.unread_messages > 0,
        },
        {
            title: 'Discounts / Coupons',
            value: formatPrice(stats.total_discounts),
            meta: `${stats.discounted_orders} used · ${stats.active_coupons} active`,
            href: '/admin/coupons',
            icon: Ticket,
        },
        {
            title: 'Inventory Alerts',
            value: stats.low_stock_products,
            meta: `${stats.out_of_stock_products} out · ${stats.active_products} active`,
            href: '/admin/inventory',
            icon: Boxes,
            highlight: stats.low_stock_products > 0,
        },
        {
            title: 'Reviews & Rating',
            value: `${stats.avg_rating}★`,
            meta: `${stats.pending_reviews} pending · ${stats.total_reviews} total`,
            href: '/admin/reviews',
            icon: Star,
            highlight: stats.pending_reviews > 0,
        },
        {
            title: 'Voice AI',
            value: ai_summary.total_actions,
            meta: `${ai_summary.provider_calls} LLM calls · EN/BN`,
            href: '/admin/ai',
            icon: Bot,
        },
    ];

    return (
        <AdminLayout
            title="Store Overview"
            subtitle={generated_at ? `Live data · Updated at ${generated_at}` : 'Live 1-click operational overview'}
            headerActions={
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                            router.reload({
                                only: ['stats', 'recent_orders', 'top_products', 'ai_summary', 'generated_at'],
                            })
                        }
                        className="gap-1.5"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh
                    </Button>
                    <Link href="/admin/orders">
                        <Button variant="outline" size="sm" className="gap-1.5">
                            <ShoppingBag className="h-3.5 w-3.5" />
                            Orders
                        </Button>
                    </Link>
                    <Link href="/admin/products/create">
                        <Button size="sm" className="gap-1.5">
                            <Plus className="h-3.5 w-3.5" />
                            Add Product
                        </Button>
                    </Link>
                </div>
            }
        >
            {/* Row 1: Primary 4 KPIs */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {primaryKpis.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <Link
                            key={kpi.title}
                            href={kpi.href}
                            className="group rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-slate-300 hover:bg-slate-50/50"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-muted-foreground">{kpi.title}</span>
                                <Icon className="h-4 w-4 text-slate-400 transition-colors group-hover:text-primary" />
                            </div>
                            <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">{kpi.value}</p>
                            <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                                <span className="truncate">{kpi.meta}</span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                            </div>
                        </Link>
                    );
                })}
            </div>

            {/* Row 2: Order Pipeline (6 compact tiles) */}
            <div className="mt-4">
                <div className="mb-2 flex items-center justify-between px-0.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Order Pipeline
                    </h2>
                    <Link href="/admin/orders" className="text-xs font-medium text-primary hover:underline">
                        View all →
                    </Link>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                    {orderTiles.map((tile) => {
                        const Icon = tile.icon;
                        return (
                            <Link
                                key={tile.title}
                                href={tile.href}
                                className="group rounded-xl border border-border bg-card px-3 py-2.5 transition-colors hover:border-slate-300 hover:bg-slate-50/50"
                            >
                                <div className="flex items-center justify-between gap-1.5">
                                    <span className="flex items-center gap-1.5 truncate text-[11px] font-medium text-muted-foreground">
                                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${tile.dot}`} />
                                        <span className="truncate">{tile.title}</span>
                                    </span>
                                    <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-foreground" />
                                </div>
                                <p className="mt-1 text-lg font-bold tracking-tight text-foreground">{tile.value}</p>
                                <p className="truncate text-[11px] text-muted-foreground">{tile.meta}</p>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Row 3: CRM, Inventory & AI (6 compact tiles) */}
            <div className="mt-4">
                <h2 className="mb-2 px-0.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Operations, CRM &amp; AI
                </h2>
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                    {operationsTiles.map((tile) => {
                        const Icon = tile.icon;
                        return (
                            <Link
                                key={tile.title}
                                href={tile.href}
                                className={`group rounded-xl border px-3 py-2.5 transition-colors hover:border-slate-300 hover:bg-slate-50/50 ${
                                    tile.highlight ? 'border-amber-200/80 bg-amber-50/30' : 'border-border bg-card'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-1.5">
                                    <span className="truncate text-[11px] font-medium text-muted-foreground">
                                        {tile.title}
                                    </span>
                                    <Icon className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-foreground" />
                                </div>
                                <p className="mt-1 text-lg font-bold tracking-tight text-foreground">{tile.value}</p>
                                <p className="truncate text-[11px] text-muted-foreground">{tile.meta}</p>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Row 4: Recent Orders & Top-Selling Products */}
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
                <Card className="rounded-xl shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between px-4 py-3">
                        <CardTitle className="text-sm font-semibold">Recent Orders</CardTitle>
                        <Link href="/admin/orders" className="text-xs font-medium text-primary hover:underline">
                            Manage all →
                        </Link>
                    </CardHeader>
                    <CardContent className="space-y-1 px-3 pb-3">
                        {recent_orders.length === 0 ? (
                            <p className="py-4 text-center text-xs text-muted-foreground">No orders placed yet.</p>
                        ) : (
                            recent_orders.map((order) => (
                                <Link
                                    key={order.id}
                                    href={`/admin/orders/${order.order_number}/details`}
                                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-muted/50"
                                >
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-foreground">{order.order_number}</p>
                                        <p className="truncate text-[11px] text-muted-foreground">
                                            {order.customer_name}
                                            {order.customer_phone ? ` · ${order.customer_phone}` : ''}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <Badge
                                            variant="outline"
                                            className={`text-[10px] capitalize ${statusTone[order.status] ?? ''}`}
                                        >
                                            {order.status}
                                        </Badge>
                                        <span className="min-w-[68px] text-right text-xs font-semibold">
                                            {formatPrice(order.grand_total)}
                                        </span>
                                    </div>
                                </Link>
                            ))
                        )}
                    </CardContent>
                </Card>

                <Card className="rounded-xl shadow-none">
                    <CardHeader className="flex flex-row items-center justify-between px-4 py-3">
                        <CardTitle className="text-sm font-semibold">Top-Selling Products</CardTitle>
                        <Link href="/admin/products" className="text-xs font-medium text-primary hover:underline">
                            All products →
                        </Link>
                    </CardHeader>
                    <CardContent className="space-y-1 px-3 pb-3">
                        {top_products.length === 0 ? (
                            <p className="py-4 text-center text-xs text-muted-foreground">No product sales yet.</p>
                        ) : (
                            top_products.map((p) => (
                                <Link
                                    key={p.id}
                                    href={`/admin/products/${p.slug}/edit`}
                                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-muted/50"
                                >
                                    <div className="min-w-0 pr-3">
                                        <p className="truncate text-xs font-semibold text-foreground">{p.name}</p>
                                        <p className="text-[11px] text-muted-foreground">
                                            SKU: {p.sku} · {formatPrice(p.sale_price ?? p.price)}
                                        </p>
                                    </div>
                                    <Badge variant="secondary" className="shrink-0 text-[10px] font-semibold">
                                        {p.sales_count} sold
                                    </Badge>
                                </Link>
                            ))
                        )}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
