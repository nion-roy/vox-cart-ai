import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import { adminNotificationApi } from '@/services/adminNotificationApi';
import {
    LayoutDashboard,
    Package,
    FolderTree,
    Tag,
    ShoppingCart,
    Users,
    Boxes,
    Ticket,
    CreditCard,
    Truck,
    Bot,
    Settings,
    Star,
    LogOut,
    Store,
    ChevronDown,
    ChevronRight,
    Menu,
    X,
    Bell,
    UserPlus,
    CheckCheck,
    History,
    SlidersHorizontal,
    Globe,
    Sparkles,
    FileText,
    LayoutTemplate,
    Mail,
    Newspaper,
    Search,
    User,
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { PageProps } from '@/types';

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

interface AdminLayoutProps {
    title: string;
    subtitle?: string;
    breadcrumbs?: BreadcrumbItem[];
    headerActions?: React.ReactNode;
    children: React.ReactNode;
}

interface NavChild {
    label: string;
    href: string;
    icon: LucideIcon;
}

interface NavItem {
    id: string;
    label: string;
    icon: LucideIcon;
    href?: string;
    children?: NavChild[];
}

const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
    {
        id: 'catalog',
        label: 'Catalog',
        icon: Package,
        children: [
            { label: 'Products', href: '/admin/products', icon: Package },
            { label: 'Categories', href: '/admin/categories', icon: FolderTree },
            { label: 'Brands', href: '/admin/brands', icon: Tag },
            { label: 'Attributes', href: '/admin/attributes', icon: SlidersHorizontal },
            { label: 'Reviews', href: '/admin/reviews', icon: Star },
        ],
    },
    {
        id: 'stock',
        label: 'Stock',
        icon: Boxes,
        children: [
            { label: 'Management', href: '/admin/inventory', icon: Boxes },
            { label: 'Adjustments', href: '/admin/stock-adjustments', icon: SlidersHorizontal },
        ],
    },
    {
        id: 'sales',
        label: 'Sales & Fulfillment',
        icon: ShoppingCart,
        children: [
            { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
            { label: 'Marketing Leads', href: '/admin/leads', icon: UserPlus },
            { label: 'Payments', href: '/admin/payments', icon: CreditCard },
            { label: 'Shipping', href: '/admin/shipping', icon: Truck },
            { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
        ],
    },
    { id: 'customers', label: 'Customers', href: '/admin/customers', icon: Users },
    {
        id: 'website',
        label: 'Website',
        icon: Globe,
        children: [
            { label: 'Home Header', href: '/admin/website/home-header', icon: Sparkles },
            { label: 'Pages', href: '/admin/website/pages', icon: FileText },
            { label: 'Blog', href: '/admin/website/blog', icon: Newspaper },
            { label: 'Landing Builder', href: '/admin/website/landing-builder', icon: LayoutTemplate },
            { label: 'Contact Messages', href: '/admin/website/contact-messages', icon: Mail },
        ],
    },
    { id: 'ai', label: 'Voice AI', href: '/admin/ai', icon: Bot },
    { id: 'audit', label: 'Activity Logs', href: '/admin/audit-logs', icon: History },
    { id: 'settings', label: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminLayout({ title, subtitle, breadcrumbs, headerActions, children }: AdminLayoutProps) {
    const { url, props } = usePage<PageProps>();
    const { auth, app } = props;
    const currentPath = url.split('?')[0];

    const resolvedBreadcrumbs: BreadcrumbItem[] = breadcrumbs ?? (() => {
        const items: BreadcrumbItem[] = [{ label: 'Dashboard', href: '/admin/dashboard' }];
        const matchedGroup = navItems.find((item) =>
            item.children?.some((child) =>
                currentPath === child.href || currentPath.startsWith(`${child.href}/`)
            )
        );
        if (matchedGroup) {
            items.push({ label: matchedGroup.label });
            const matchedChild = matchedGroup.children?.find(
                (child) => currentPath === child.href || currentPath.startsWith(`${child.href}/`)
            );
            if (matchedChild && currentPath !== matchedChild.href) {
                items.push({ label: matchedChild.label, href: matchedChild.href });
            }
        }
        if (currentPath !== '/admin/dashboard' && currentPath !== '/admin') {
            items.push({ label: title });
        }
        return items;
    })();

    const isRouteActive = (href: string) =>
        href === '/admin/dashboard'
            ? currentPath === '/admin/dashboard' || currentPath === '/admin'
            : currentPath === href || currentPath.startsWith(`${href}/`);

    const activeParentId =
        navItems.find((item) => item.children?.some((child) => isRouteActive(child.href)))?.id ?? null;

    const [openGroup, setOpenGroup] = useState<string | null>(activeParentId);
    const [mobileOpen, setMobileOpen] = useState(false);
    useLockBodyScroll(mobileOpen);

    const globalDateFilter = props.admin_date_filter ?? { from: null, to: null };
    const [dateFrom, setDateFrom] = useState<string>(globalDateFilter.from ?? '');
    const [dateTo, setDateTo] = useState<string>(globalDateFilter.to ?? '');
    const [dateSaving, setDateSaving] = useState(false);
    const [headerSearch, setHeaderSearch] = useState('');

    useEffect(() => {
        setDateFrom(globalDateFilter.from ?? '');
        setDateTo(globalDateFilter.to ?? '');
    }, [globalDateFilter.from, globalDateFilter.to]);

    const formatLocalDate = (d: Date) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    const applyGlobalDateFilter = (from: string | null, to: string | null) => {
        setDateSaving(true);
        router.post(
            '/admin/date-filter',
            { date_from: from || null, date_to: to || null },
            {
                preserveScroll: true,
                onFinish: () => setDateSaving(false),
            }
        );
    };

    const applyDatePreset = (preset: 'all' | 'today' | '7d' | '30d') => {
        if (preset === 'all') {
            setDateFrom('');
            setDateTo('');
            applyGlobalDateFilter(null, null);
            return;
        }
        const now = new Date();
        const toStr = formatLocalDate(now);
        const start = new Date(now);
        if (preset === '7d') start.setDate(now.getDate() - 6);
        if (preset === '30d') start.setDate(now.getDate() - 29);
        const fromStr = formatLocalDate(start);
        setDateFrom(fromStr);
        setDateTo(toStr);
        applyGlobalDateFilter(fromStr, toStr);
    };

    const hasGlobalDateFilter = Boolean(globalDateFilter.from || globalDateFilter.to);

    const handleHeaderSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const q = headerSearch.trim();
        let target = '/admin/orders';
        if (currentPath.startsWith('/admin/products')) target = '/admin/products';
        else if (currentPath.startsWith('/admin/customers')) target = '/admin/customers';
        else if (currentPath.startsWith('/admin/leads')) target = '/admin/leads';
        else if (currentPath.startsWith('/admin/payments')) target = '/admin/payments';
        else if (currentPath.startsWith('/admin/inventory')) target = '/admin/inventory';
        else if (currentPath.startsWith('/admin/audit-logs')) target = '/admin/audit-logs';
        else if (currentPath.startsWith('/admin/ai')) target = '/admin/ai';

        router.get(target, q ? { search: q } : {}, { preserveScroll: true });
    };

    const [notifOpen, setNotifOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [notifications, setNotifications] = useState<
        Array<{
            id: number;
            type: string;
            title: string;
            message: string;
            link: string | null;
            is_read: boolean;
            created_at: string;
        }>
    >([]);
    const notifRef = useRef<HTMLDivElement | null>(null);
    const profileRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (activeParentId) {
            setOpenGroup(activeParentId);
        }
    }, [activeParentId]);

    useEffect(() => {
        let active = true;
        const fetchNotifs = () => {
            adminNotificationApi
                .poll()
                .then((data) => {
                    if (!active) return;
                    setUnreadCount(data.unread_count);
                    setNotifications(data.notifications);
                })
                .catch(() => {});
        };

        fetchNotifs();
        const interval = window.setInterval(fetchNotifs, 5000);
        return () => {
            active = false;
            window.clearInterval(interval);
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
                setNotifOpen(false);
            }
            if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
                setProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNotificationClick = async (n: { id: number; link: string | null; is_read: boolean }) => {
        setNotifOpen(false);
        if (!n.is_read) {
            setUnreadCount((c) => Math.max(0, c - 1));
            setNotifications((prev) => prev.filter((item) => item.id !== n.id));
            adminNotificationApi.markRead(n.id).catch(() => {});
        }
        if (n.link) {
            router.visit(n.link);
        }
    };

    const handleMarkAllRead = () => {
        setUnreadCount(0);
        setNotifications([]);
        adminNotificationApi.markAllRead().catch(() => {});
    };

    const handleToggleGroup = (id: string) => {
        setOpenGroup((prev) => (prev === id ? null : id));
    };

    const sidebarContent = (
        <div className="flex h-full flex-col bg-slate-900 text-slate-100">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
                <Link href="/admin/dashboard" className="font-bold tracking-tight text-white">
                    {app.name} <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-xs font-medium text-indigo-300">Admin</span>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
                    aria-label="Close sidebar"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const hasChildren = Boolean(item.children && item.children.length > 0);
                    const isParentActive = hasChildren
                        ? item.children!.some((c) => isRouteActive(c.href))
                        : item.href
                          ? isRouteActive(item.href)
                          : false;
                    const isExpanded = openGroup === item.id;

                    if (!hasChildren && item.href) {
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                onClick={() => setOpenGroup(null)}
                                className={cn(
                                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                                    isParentActive
                                        ? 'bg-indigo-600 text-white shadow-xs'
                                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                )}
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{item.label}</span>
                            </Link>
                        );
                    }

                    return (
                        <div key={item.id} className="space-y-1">
                            <button
                                type="button"
                                onClick={() => handleToggleGroup(item.id)}
                                className={cn(
                                    'flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                                    isParentActive
                                        ? 'bg-slate-800 text-white'
                                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                                )}
                            >
                                <span className="flex items-center gap-3">
                                    <Icon className={cn('h-4 w-4 shrink-0', isParentActive && 'text-indigo-400')} />
                                    <span>{item.label}</span>
                                </span>
                                <ChevronDown
                                    className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-180')}
                                />
                            </button>

                            {isExpanded && item.children && (
                                <div className="ml-4 space-y-1 border-l border-slate-700/80 pl-3">
                                    {item.children.map((child) => {
                                        const ChildIcon = child.icon;
                                        const childActive = isRouteActive(child.href);
                                        return (
                                            <Link
                                                key={child.href}
                                                href={child.href}
                                                className={cn(
                                                    'flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors',
                                                    childActive
                                                        ? 'bg-indigo-600 text-white'
                                                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                                )}
                                            >
                                                <ChildIcon className="h-3.5 w-3.5 shrink-0" />
                                                <span>{child.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    );
                })}
            </nav>

            <div className="shrink-0 space-y-2 border-t border-slate-800 bg-slate-950/60 p-3">
                <Link
                    href="/"
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
                >
                    <Store className="h-4 w-4" />
                    View Storefront
                </Link>
                <div className="flex items-center justify-between rounded-lg px-2 py-1.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-bold text-indigo-400">
                            {auth.user?.name?.charAt(0).toUpperCase() || 'A'}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-white">{auth.user?.name || 'Admin'}</p>
                            <p className="truncate text-[10px] text-slate-400">{auth.user?.phone || auth.user?.email}</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.post('/logout')}
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-rose-400"
                        title="Sign out"
                        aria-label="Sign out"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 text-foreground print:min-h-0 print:bg-white">
            <Head title={`${title} — Admin | ${app.name}`} />

            <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-800 lg:block print:hidden">
                {sidebarContent}
            </aside>

            {mobileOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden">
                    <div
                        className="fixed inset-0 bg-slate-950/60"
                        onClick={() => setMobileOpen(false)}
                    />
                    <aside className="relative z-10 w-64">{sidebarContent}</aside>
                </div>
            )}

            {/* Mobile Top Navbar */}
            <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 text-slate-900 lg:hidden print:hidden">
                <Link href="/admin/dashboard" className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                        {app.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold tracking-tight text-slate-900">{app.name}</span>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="cursor-pointer rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    aria-label="Open sidebar"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </div>

            <div className="flex min-h-screen flex-col lg:pl-64 print:min-h-0 print:pl-0">
                <header className="sticky top-0 z-20 flex min-h-16 items-center border-b border-slate-200 bg-white px-4 py-2 text-slate-900 sm:px-6 xl:h-16 xl:py-0 print:hidden">
                    <div className="flex w-full flex-wrap items-center justify-between gap-3">
                        {/* Left: Search */}
                        <form onSubmit={handleHeaderSearch} className="w-48 shrink-0 sm:w-64">
                            <Input
                                type="search"
                                leftIcon={Search}
                                value={headerSearch}
                                onChange={(e) => setHeaderSearch(e.target.value)}
                                placeholder="Search..."
                                aria-label="Search admin"
                                className="h-8 rounded-md border-slate-200 bg-slate-50 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
                            />
                        </form>

                        {/* Middle: Global Between-Date Filter */}
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyGlobalDateFilter(dateFrom || null, dateTo || null);
                            }}
                            className="order-3 flex w-full flex-wrap items-center justify-center gap-1.5 xl:order-2 xl:flex-1"
                        >
                            <div className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-100 p-0.5">
                                {(
                                    [
                                        { key: 'all', label: 'All', active: !hasGlobalDateFilter },
                                        { key: 'today', label: 'Today', active: false },
                                        { key: '7d', label: '7D', active: false },
                                        { key: '30d', label: '30D', active: false },
                                    ] as const
                                ).map((preset) => (
                                    <Button
                                        key={preset.key}
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        disabled={dateSaving}
                                        onClick={() => applyDatePreset(preset.key)}
                                        className={`h-7 rounded-sm px-2.5 text-[11px] ${
                                            preset.active
                                                ? 'bg-white font-semibold text-slate-900 shadow-2xs hover:bg-white'
                                                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                                        }`}
                                    >
                                        {preset.label}
                                    </Button>
                                ))}
                            </div>

                            <div className="flex items-center gap-1.5">
                                <div className="w-[132px]">
                                    <Input
                                        type="date"
                                        value={dateFrom}
                                        onChange={(e) => setDateFrom(e.target.value)}
                                        aria-label="Filter from date"
                                        className="h-8 rounded-md border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white"
                                    />
                                </div>
                                <span className="text-xs text-slate-400">–</span>
                                <div className="w-[132px]">
                                    <Input
                                        type="date"
                                        value={dateTo}
                                        onChange={(e) => setDateTo(e.target.value)}
                                        aria-label="Filter to date"
                                        className="h-8 rounded-md border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white"
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                size="sm"
                                disabled={dateSaving}
                                loading={dateSaving}
                                className="h-8 rounded-md px-3 text-xs"
                            >
                                Apply
                            </Button>

                            {hasGlobalDateFilter && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={dateSaving}
                                    onClick={() => applyDatePreset('all')}
                                    title="Clear global date filter"
                                    className="h-8 gap-1 rounded-md border-rose-200 bg-rose-50 px-2.5 text-xs text-rose-600 hover:bg-rose-100 hover:text-rose-700"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    Clear
                                </Button>
                            )}
                        </form>

                        {/* Right: Notifications & Profile */}
                        <div className="order-2 flex shrink-0 items-center gap-2.5 xl:order-3">
                            {/* Real-time Notification Bell */}
                            <div ref={notifRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setNotifOpen((prev) => !prev);
                                        setProfileOpen(false);
                                    }}
                                    className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100"
                                    aria-label="Admin notifications"
                                >
                                    <Bell className="h-4 w-4" />
                                    {unreadCount > 0 && (
                                        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                                            {unreadCount > 99 ? '99+' : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {notifOpen && (
                                    <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-card shadow-xl sm:w-96">
                                        <div className="flex items-center justify-between border-b border-border bg-slate-50 px-4 py-2.5">
                                            <span className="text-xs font-bold text-foreground">
                                                Live Notifications ({unreadCount} unread)
                                            </span>
                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllRead}
                                                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                                                >
                                                    <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                                                </button>
                                            )}
                                        </div>

                                        <div className="max-h-80 divide-y divide-border overflow-y-auto">
                                            {notifications.length === 0 ? (
                                                <div className="py-8 text-center text-xs text-muted-foreground">
                                                    No notifications yet.
                                                </div>
                                            ) : (
                                                notifications.map((n) => (
                                                    <button
                                                        key={n.id}
                                                        type="button"
                                                        onClick={() => handleNotificationClick(n)}
                                                        className={`w-full cursor-pointer px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                                                            !n.is_read ? 'bg-indigo-50/50' : 'bg-white'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span
                                                                className={`text-xs font-semibold ${
                                                                    n.type === 'incomplete_lead'
                                                                        ? 'text-amber-700'
                                                                        : n.type === 'review'
                                                                          ? 'text-indigo-700'
                                                                          : n.type === 'customer'
                                                                            ? 'text-emerald-700'
                                                                            : 'text-foreground'
                                                                }`}
                                                            >
                                                                {n.title}
                                                            </span>
                                                            {!n.is_read && (
                                                                <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                                                            )}
                                                        </div>
                                                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                                                            {n.message}
                                                        </p>
                                                        {(n as { time_ago?: string }).time_ago && (
                                                            <p className="mt-1 text-[10px] font-medium text-slate-400">
                                                                {(n as { time_ago?: string }).time_ago}
                                                            </p>
                                                        )}
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Profile Avatar & Dropdown */}
                            <div ref={profileRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setProfileOpen((prev) => !prev);
                                        setNotifOpen(false);
                                    }}
                                    className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-bold text-primary-foreground shadow-xs ring-2 ring-primary/15 transition-opacity hover:opacity-90"
                                    aria-label="Open profile menu"
                                >
                                    {auth.user?.avatar_url ? (
                                        <img
                                            src={auth.user.avatar_url}
                                            alt={auth.user?.name || 'Admin'}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        (auth.user?.name || auth.user?.email || 'A').charAt(0).toUpperCase()
                                    )}
                                </button>

                                {profileOpen && (
                                    <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
                                        <div className="border-b border-border px-4 py-3">
                                            <p className="truncate text-sm font-bold text-foreground">
                                                {auth.user?.name || 'Admin'}
                                            </p>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {auth.user?.email || auth.user?.phone}
                                            </p>
                                        </div>
                                        <div className="p-1.5">
                                            <Link
                                                href="/account/profile"
                                                onClick={() => setProfileOpen(false)}
                                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                                            >
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                Your Profile
                                            </Link>
                                            <Link
                                                href="/admin/settings"
                                                onClick={() => setProfileOpen(false)}
                                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                                            >
                                                <Settings className="h-4 w-4 text-muted-foreground" />
                                                Settings
                                            </Link>
                                        </div>
                                        <div className="border-t border-border p-1.5">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setProfileOpen(false);
                                                    router.post('/logout');
                                                }}
                                                className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
                                            >
                                                <LogOut className="h-4 w-4" />
                                                Sign out
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </header>
                <main className="flex-1 p-4 sm:p-6 print:p-0">
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
                        <div>
                            <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap items-center gap-1 text-xs text-slate-500">
                                {resolvedBreadcrumbs.map((crumb, idx) => (
                                    <React.Fragment key={`${crumb.label}-${idx}`}>
                                        {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                                        {crumb.href && idx < resolvedBreadcrumbs.length - 1 ? (
                                            <Link href={crumb.href} className="hover:text-primary">
                                                {crumb.label}
                                            </Link>
                                        ) : (
                                            <span className={idx === resolvedBreadcrumbs.length - 1 ? 'font-medium text-slate-700' : ''}>
                                                {crumb.label}
                                            </span>
                                        )}
                                    </React.Fragment>
                                ))}
                            </nav>
                            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">{title}</h1>
                            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
                        </div>
                        {headerActions && <div className="flex shrink-0 items-center gap-2">{headerActions}</div>}
                    </div>
                    {children}
                </main>
            </div>
        </div>
    );
}
