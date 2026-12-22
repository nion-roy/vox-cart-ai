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
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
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
    { id: 'dashboard', label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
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
        const items: BreadcrumbItem[] = [{ label: 'Dashboard', href: '/admin' }];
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
        if (currentPath !== '/admin') {
            items.push({ label: title });
        }
        return items;
    })();

    const isRouteActive = (href: string) =>
        href === '/admin' ? currentPath === '/admin' : currentPath === href || currentPath.startsWith(`${href}/`);

    const activeParentId =
        navItems.find((item) => item.children?.some((child) => isRouteActive(child.href)))?.id ?? null;

    const [openGroup, setOpenGroup] = useState<string | null>(activeParentId);
    const [mobileOpen, setMobileOpen] = useState(false);
    useLockBodyScroll(mobileOpen);

    const [notifOpen, setNotifOpen] = useState(false);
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
                <Link href="/admin" className="font-bold tracking-tight text-white">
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
            <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3 text-white lg:hidden print:hidden">
                <Link href="/admin" className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white">
                        {app.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="font-bold tracking-tight">{app.name}</span>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    className="cursor-pointer rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
                    aria-label="Open sidebar"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </div>

            <div className="flex min-h-screen flex-col lg:pl-64 print:min-h-0 print:pl-0">
                <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 print:hidden">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                            <span className="font-semibold text-slate-800">{app.name}</span>
                            <span>/</span>
                            <span>Admin Panel</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">

                            {/* Real-time Notification Bell */}
                            <div ref={notifRef} className="relative">
                                <button
                                    type="button"
                                    onClick={() => setNotifOpen((prev) => !prev)}
                                    className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50"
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

                            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                                {auth.user?.email || auth.user?.phone}
                            </span>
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
