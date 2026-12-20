import React, { useMemo, useState } from 'react';
import {
    Package,
    Clock,
    CheckCircle2,
    Wallet,
    Search,
    LayoutDashboard,
    ListFilter,
    XCircle,
    PackageOpen,
} from 'lucide-react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { CustomerStatCard } from '@/components/customer/CustomerStatCard';
import { OrderListCard, type CustomerOrderSummary } from '@/components/customer/OrderListCard';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatPrice } from '@/lib/utils';

type StatusFilter = 'all' | 'active' | 'delivered' | 'cancelled';

export default function Orders({ orders }: { orders: { data: CustomerOrderSummary[] } }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

    const list = orders?.data ?? [];

    const stats = useMemo(() => {
        const total = list.length;
        const active = list.filter((o) => ['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)).length;
        const delivered = list.filter((o) => o.status === 'delivered').length;
        const totalSpent = list
            .filter((o) => o.status !== 'cancelled')
            .reduce((sum, o) => sum + Number(o.grand_total || 0), 0);
        return { total, active, delivered, totalSpent };
    }, [list]);

    const filteredOrders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return list.filter((o) => {
            if (statusFilter === 'active' && !['pending', 'confirmed', 'processing', 'shipped'].includes(o.status)) {
                return false;
            }
            if (statusFilter === 'delivered' && o.status !== 'delivered') {
                return false;
            }
            if (statusFilter === 'cancelled' && o.status !== 'cancelled') {
                return false;
            }
            if (q && !o.order_number.toLowerCase().includes(q)) {
                return false;
            }
            return true;
        });
    }, [list, searchQuery, statusFilter]);

    const filterTabs: Array<{ key: StatusFilter; label: string; icon: React.ComponentType<{ className?: string }> }> = [
        { key: 'all', label: `All (${stats.total})`, icon: ListFilter },
        { key: 'active', label: `Active (${stats.active})`, icon: Clock },
        { key: 'delivered', label: `Delivered (${stats.delivered})`, icon: CheckCircle2 },
        { key: 'cancelled', label: 'Cancelled', icon: XCircle },
    ];

    return (
        <CustomerLayout title="My Orders">
            <div className="space-y-6">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <LayoutDashboard className="h-5 w-5" />
                    </span>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">Order Dashboard</h1>
                        <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                            Track your purchases, check delivery status, and manage active orders.
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    <CustomerStatCard label="Total Orders" value={stats.total} icon={Package} />
                    <CustomerStatCard
                        label="In Progress"
                        value={stats.active}
                        icon={Clock}
                        iconClassName="bg-amber-500/10 text-amber-600"
                    />
                    <CustomerStatCard
                        label="Delivered"
                        value={stats.delivered}
                        icon={CheckCircle2}
                        iconClassName="bg-emerald-500/10 text-emerald-600"
                    />
                    <CustomerStatCard
                        label="Total Spent"
                        value={formatPrice(stats.totalSpent)}
                        icon={Wallet}
                        iconClassName="bg-indigo-500/10 text-indigo-600"
                    />
                </div>

                {list.length === 0 ? (
                    <EmptyState
                        icon={PackageOpen}
                        title="No orders yet"
                        description="Once you place an order, you can track its status and timeline here."
                        actionLabel="Start Shopping"
                        onAction={() => (window.location.href = '/products')}
                    />
                ) : (
                    <>
                        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:p-3.5">
                            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
                                {filterTabs.map((tab) => {
                                    const Icon = tab.icon;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setStatusFilter(tab.key)}
                                            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:justify-start sm:py-1.5 ${
                                                statusFilter === tab.key
                                                    ? 'bg-primary text-primary-foreground shadow-2xs'
                                                    : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                                            }`}
                                        >
                                            <Icon className="h-3.5 w-3.5 shrink-0" />
                                            <span className="truncate">{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                            <div className="w-full sm:w-60">
                                <Input
                                    leftIcon={Search}
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search order #..."
                                    className="h-9 text-xs"
                                />
                            </div>
                        </div>

                        {filteredOrders.length === 0 ? (
                            <EmptyState
                                icon={Search}
                                title="No matching orders found"
                                description="Try clearing your search or switching the status filter."
                            />
                        ) : (
                            <div className="space-y-3">
                                {filteredOrders.map((order) => (
                                    <OrderListCard key={order.id} order={order} />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </CustomerLayout>
    );
}
