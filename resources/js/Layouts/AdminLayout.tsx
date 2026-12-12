import React, { useEffect, useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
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
    LogOut,
    Store,
    ChevronDown,
    Menu,
    X,
    type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PageProps } from '@/types';

interface AdminLayoutProps {
    title: string;
    subtitle?: string;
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
            { label: 'Inventory', href: '/admin/inventory', icon: Boxes },
        ],
    },
    {
        id: 'sales',
        label: 'Sales & Fulfillment',
        icon: ShoppingCart,
        children: [
            { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
            { label: 'Payments', href: '/admin/payments', icon: CreditCard },
            { label: 'Shipping', href: '/admin/shipping', icon: Truck },
            { label: 'Coupons', href: '/admin/coupons', icon: Ticket },
        ],
    },
    { id: 'customers', label: 'Customers', href: '/admin/customers', icon: Users },
    { id: 'ai', label: 'Voice AI', href: '/admin/ai', icon: Bot },
    { id: 'settings', label: 'Settings', href: '/admin/settings', icon: Settings },
];

export function AdminLayout({ title, subtitle, headerActions, children }: AdminLayoutProps) {
    const { url, props } = usePage<PageProps>();
    const { auth, app } = props;
    const currentPath = url.split('?')[0];

    const isRouteActive = (href: string) =>
        href === '/admin' ? currentPath === '/admin' : currentPath === href || currentPath.startsWith(`${href}/`);

    const activeParentId =
        navItems.find((item) => item.children?.some((child) => isRouteActive(child.href)))?.id ?? null;

    const [openGroup, setOpenGroup] = useState<string | null>(activeParentId);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (activeParentId) {
            setOpenGroup(activeParentId);
        }
    }, [activeParentId]);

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
        <div className="min-h-screen bg-slate-50 text-foreground print:bg-white">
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

            <div className="flex min-h-screen flex-col lg:pl-64 print:pl-0">
                <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3.5 sm:px-6 print:hidden">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-lg font-bold text-slate-800 sm:text-xl">{title}</h1>
                            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {headerActions ?? (
                                <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                                    {auth.user?.email || auth.user?.phone}
                                </span>
                            )}
                        </div>
                    </div>
                </header>
                <main className="flex-1 p-4 sm:p-6">{children}</main>
            </div>
        </div>
    );
}
