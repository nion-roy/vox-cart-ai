import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    Package,
    MapPin,
    User,
    ShoppingBag,
    Mic,
    ChevronRight,
    type LucideIcon,
} from 'lucide-react';

interface NavItem {
    href: string;
    label: string;
    description: string;
    icon: LucideIcon;
    active: boolean;
}

interface CustomerSidebarProps {
    currentUrl: string;
    userName?: string | null;
    userEmail?: string | null;
    userAvatar?: string | null;
    onOpenVoice: () => void;
}

export function CustomerSidebar({
    currentUrl,
    userName,
    userEmail,
    userAvatar,
    onOpenVoice,
}: CustomerSidebarProps) {
    const [liveAvatar, setLiveAvatar] = useState<string | null | undefined>(userAvatar);

    useEffect(() => {
        setLiveAvatar(userAvatar);
    }, [userAvatar]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onAvatarPreview = (event: Event) => {
            const custom = event as CustomEvent<{ url: string | null }>;
            setLiveAvatar(custom.detail?.url ?? null);
        };
        window.addEventListener('voxcart:avatar-preview', onAvatarPreview);
        return () => window.removeEventListener('voxcart:avatar-preview', onAvatarPreview);
    }, []);
    const initials = (userName || 'U')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    const navItems: NavItem[] = [
        {
            href: '/orders',
            label: 'My Orders',
            description: 'Track & manage orders',
            icon: Package,
            active: currentUrl.startsWith('/orders'),
        },
        {
            href: '/account/addresses',
            label: 'Saved Addresses',
            description: 'Delivery locations',
            icon: MapPin,
            active: currentUrl.startsWith('/account/addresses'),
        },
        {
            href: '/account/profile',
            label: 'Profile & Language',
            description: 'Account & Voice AI',
            icon: User,
            active: currentUrl.startsWith('/account/profile'),
        },
    ];

    return (
        <>
            {/* Mobile compact profile bar + horizontal navigation pills */}
            <div className="space-y-3 print:hidden lg:hidden">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-bold text-primary">
                            {liveAvatar ? (
                                <img
                                    src={liveAvatar}
                                    alt={userName || 'Customer'}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                initials || <User className="h-4 w-4" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">{userName || 'Customer'}</p>
                            <p className="truncate text-[11px] text-muted-foreground">{userEmail || 'Welcome back'}</p>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                            href="/products"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground"
                        >
                            <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                            <span>Shop</span>
                        </Link>
                        <button
                            type="button"
                            onClick={onOpenVoice}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-primary/10 px-2.5 text-xs font-semibold text-primary"
                        >
                            <Mic className="h-3.5 w-3.5" />
                            <span>AI</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-center text-[11px] font-semibold transition-colors ${
                                    item.active
                                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                        : 'border-border bg-card text-foreground hover:bg-muted'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{item.label}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* Desktop Sidebar */}
            <aside className="hidden space-y-4 print:hidden lg:sticky lg:top-32 lg:col-span-3 lg:block lg:self-start">
                <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
                    <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-base font-bold text-primary">
                            {liveAvatar ? (
                                <img
                                    src={liveAvatar}
                                    alt={userName || 'Customer'}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                initials || <User className="h-5 w-5" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-foreground">
                                {userName || 'Customer'}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                                {userEmail || 'Welcome back'}
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
                        <Link
                            href="/products"
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                        >
                            <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                            Shop
                        </Link>
                        <button
                            type="button"
                            onClick={onOpenVoice}
                            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary/10 px-2.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                        >
                            <Mic className="h-3.5 w-3.5" />
                            Voice AI
                        </button>
                    </div>
                </div>

                <nav className="space-y-1.5 rounded-2xl border border-border bg-card p-2.5 shadow-2xs">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 transition-all ${
                                    item.active
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-foreground hover:bg-muted/70'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <Icon
                                        className={`h-4 w-4 shrink-0 ${
                                            item.active ? 'text-primary-foreground' : 'text-primary'
                                        }`}
                                    />
                                    <div>
                                        <p className="text-sm font-semibold leading-tight">{item.label}</p>
                                        <p
                                            className={`text-[11px] ${
                                                item.active ? 'text-primary-foreground/80' : 'text-muted-foreground'
                                            }`}
                                        >
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                                <ChevronRight
                                    className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${
                                        item.active ? 'text-primary-foreground' : 'text-muted-foreground'
                                    }`}
                                />
                            </Link>
                        );
                    })}
                </nav>
            </aside>
        </>
    );
}
