import React, { useEffect, useRef, useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import {
    Mic,
    Search,
    ShoppingBag,
    ShoppingCart,
    User,
    Menu,
    X,
    LogOut,
    LayoutDashboard,
    Package,
    MapPin,
    Heart,
    AlignLeft,
    ChevronRight,
    FolderTree,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthModal } from '@/components/auth/AuthModal';
import { readWishlistIds } from '@/lib/wishlist';
import type { PageProps } from '@/types';

interface HeaderProps {
    onOpenVoice?: () => void;
    onOpenCart?: () => void;
    cartCount?: number;
}

export function Header({ onOpenVoice, onOpenCart, cartCount = 0 }: HeaderProps) {
    const { url, props } = usePage<PageProps>();
    const { auth, app, nav_categories = [] } = props;
    const [searchQuery, setSearchQuery] = useState('');
    const [wishlistCount, setWishlistCount] = useState(0);
    const [moreMenuOpen, setMoreMenuOpen] = useState(false);
    const moreMenuRef = useRef<HTMLDivElement | null>(null);
    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

    const [currentPath, currentQuery] = url.split('?');
    const urlParams = new URLSearchParams(currentQuery ?? '');
    const activeCategorySlug = currentPath === '/products' ? urlParams.get('category') : null;
    const isFeaturedNav =
        currentPath === '/products' &&
        (urlParams.get('featured') === '1' || urlParams.get('featured') === 'true');
    const isAllProductsNav = currentPath === '/products' && !activeCategorySlug && !isFeaturedNav;

    const openAuth = (mode: 'login' | 'register') => {
        setAuthModalMode(mode);
        setAuthModalOpen(true);
        setMoreMenuOpen(false);
    };

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const syncWishlistCount = () => {
            setWishlistCount(readWishlistIds().length);
        };
        syncWishlistCount();
        const expiryTimer = setInterval(syncWishlistCount, 60_000);
        window.addEventListener('voxcart:wishlist-updated', syncWishlistCount);
        return () => {
            clearInterval(expiryTimer);
            window.removeEventListener('voxcart:wishlist-updated', syncWishlistCount);
        };
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(url.split('?')[1] ?? '');
        setSearchQuery(params.get('q') ?? '');
    }, [url]);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onOpenAuth = (event: Event) => {
            const custom = event as CustomEvent<{ mode?: 'login' | 'register' }>;
            openAuth(custom.detail?.mode ?? 'login');
        };
        window.addEventListener('voxcart:open-auth', onOpenAuth);
        return () => window.removeEventListener('voxcart:open-auth', onOpenAuth);
    }, []);

    useEffect(() => {
        if (!moreMenuOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
                setMoreMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [moreMenuOpen]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/products', searchQuery.trim() ? { q: searchQuery.trim() } : {});
    };

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-card print:hidden">
            {/* Top Row */}
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                {/* Mobile Left Menu Button */}
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    onClick={() => {
                        if (typeof window !== 'undefined') {
                            window.dispatchEvent(new CustomEvent('voxcart:open-categories'));
                        }
                    }}
                    aria-label="Open categories menu"
                >
                    <Menu className="h-5 w-5" />
                </Button>

                {/* Brand Logo (Center on mobile, Left on desktop) */}
                <Link href="/" className="flex shrink-0 items-center gap-2.5 font-bold tracking-tight text-foreground">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                        <Mic className="h-5 w-5" />
                    </span>
                    <span className="text-lg">{app.name}</span>
                </Link>

                {/* Desktop Center Search Bar */}
                <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 items-center md:flex">
                    <div className="relative flex w-full items-center">
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search in..."
                            aria-label="Search products"
                            className="h-10 w-full rounded-lg border border-transparent bg-slate-100 pl-4 pr-20 text-sm text-foreground placeholder:text-muted-foreground focus:border-border focus:bg-white focus:outline-none"
                        />
                        <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
                            {onOpenVoice && (
                                <button
                                    type="button"
                                    onClick={onOpenVoice}
                                    className="rounded-md p-1.5 text-primary transition-colors hover:bg-white"
                                    title="Voice Search (Bangla & English)"
                                    aria-label="Open voice shopping assistant"
                                >
                                    <Mic className="h-4 w-4" />
                                </button>
                            )}
                            <button
                                type="submit"
                                className="rounded-md p-1.5 text-zinc-700 transition-colors hover:bg-white hover:text-zinc-950"
                                aria-label="Submit search"
                            >
                                <Search className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                </form>

                {/* Desktop Right Icon-over-Label Actions */}
                <div className="hidden items-center gap-5 md:flex">
                    <button
                        type="button"
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.dispatchEvent(new CustomEvent('voxcart:open-track-order'));
                            }
                        }}
                        className="flex cursor-pointer flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:text-primary"
                    >
                        <MapPin className="h-5 w-5 stroke-[1.75]" />
                        <span>Track Order</span>
                    </button>

                    {auth.user ? (
                        <Link
                            href="/orders"
                            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:text-primary"
                        >
                            <User className="h-5 w-5 stroke-[1.75]" />
                            <span className="max-w-[72px] truncate">{auth.user.name}</span>
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={() => openAuth('login')}
                            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:text-primary"
                        >
                            <User className="h-5 w-5 stroke-[1.75]" />
                            <span>Sign In</span>
                        </button>
                    )}

                    {wishlistCount > 0 && (
                        <button
                            type="button"
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    window.dispatchEvent(new CustomEvent('voxcart:open-wishlist'));
                                }
                            }}
                            className="relative flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:text-primary"
                            aria-label="Open wishlist"
                        >
                            <span className="relative">
                                <Heart className="h-5 w-5 stroke-[1.75]" />
                                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                                    {wishlistCount}
                                </span>
                            </span>
                            <span>Wishlist</span>
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onOpenCart}
                        className="relative flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:text-primary"
                        aria-label="Open shopping cart"
                    >
                        <span className="relative">
                            <ShoppingCart className="h-5 w-5 stroke-[1.75]" />
                            {cartCount > 0 && (
                                <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white">
                                    {cartCount}
                                </span>
                            )}
                        </span>
                        <span>Cart</span>
                    </button>

                    <div ref={moreMenuRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setMoreMenuOpen((v) => !v)}
                            className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 transition-colors hover:text-primary"
                            aria-label="More options"
                        >
                            <AlignLeft className="h-5 w-5 stroke-[1.75]" />
                            <span>More</span>
                        </button>

                        {moreMenuOpen && (
                            <div
                                className="absolute right-0 top-full z-50 mt-2 w-48 rounded-xl border border-border bg-card p-1.5 shadow-lg"
                                onMouseLeave={() => setMoreMenuOpen(false)}
                            >
                                <Link
                                    href="/about"
                                    onClick={() => setMoreMenuOpen(false)}
                                    className="block rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                                >
                                    About Us
                                </Link>
                                <Link
                                    href="/contact"
                                    onClick={() => setMoreMenuOpen(false)}
                                    className="block rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                                >
                                    Contact Us
                                </Link>
                                <Link
                                    href="/blog"
                                    onClick={() => setMoreMenuOpen(false)}
                                    className="block rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                                >
                                    Blog
                                </Link>
                                {auth.user && (
                                    <>
                                        <div className="my-1 border-t border-border" />
                                        <Link
                                            href="/orders"
                                            onClick={() => setMoreMenuOpen(false)}
                                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                                        >
                                            <Package className="h-3.5 w-3.5" />
                                            My Orders
                                        </Link>
                                        {auth.user.is_admin && (
                                            <Link
                                                href="/admin"
                                                onClick={() => setMoreMenuOpen(false)}
                                                className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary hover:bg-muted"
                                            >
                                                <LayoutDashboard className="h-3.5 w-3.5" />
                                                Admin Panel
                                            </Link>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMoreMenuOpen(false);
                                                router.post('/logout', {}, { preserveScroll: true });
                                            }}
                                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-destructive hover:bg-muted"
                                        >
                                            <LogOut className="h-3.5 w-3.5" />
                                            Sign out
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Mobile Right Track Order, Wishlist & Cart Buttons */}
                <div className="flex items-center gap-1 md:hidden">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                            if (typeof window !== 'undefined') {
                                window.dispatchEvent(new CustomEvent('voxcart:open-track-order'));
                            }
                        }}
                        aria-label="Track order"
                        title="Track Order"
                    >
                        <MapPin className="h-5 w-5" />
                    </Button>
                    {wishlistCount > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    window.dispatchEvent(new CustomEvent('voxcart:open-wishlist'));
                                }
                            }}
                            className="relative"
                            aria-label="Open wishlist"
                        >
                            <Heart className="h-5 w-5 text-red-500" />
                            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                                {wishlistCount}
                            </span>
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onOpenCart}
                        className="relative"
                        aria-label="Open shopping cart"
                    >
                        <ShoppingBag className="h-5 w-5" />
                        {cartCount > 0 && (
                            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-semibold text-primary-foreground">
                                {cartCount}
                            </span>
                        )}
                    </Button>
                </div>
            </div>

            {/* Desktop Second Row: Dark Category Navigation Bar */}
            <nav
                aria-label="Primary categories"
                className="hidden bg-[#06231d] text-white/80 md:block"
            >
                <div className="mx-auto flex h-11 max-w-7xl items-center gap-6 overflow-x-auto px-4 text-xs font-medium sm:px-6 lg:px-8">
                    <Link
                        href="/products"
                        className={`shrink-0 whitespace-nowrap py-3 transition-colors ${
                            isAllProductsNav
                                ? 'border-b-2 border-emerald-400 font-semibold text-emerald-400'
                                : 'hover:text-white'
                        }`}
                    >
                        All Products
                    </Link>
                    <Link
                        href="/products?featured=1"
                        className={`shrink-0 whitespace-nowrap py-3 transition-colors ${
                            isFeaturedNav
                                ? 'border-b-2 border-emerald-400 font-semibold text-emerald-400'
                                : 'hover:text-white'
                        }`}
                    >
                        Featured
                    </Link>
                    {nav_categories.map((cat) => {
                        const isActive = activeCategorySlug === cat.slug;
                        return (
                            <Link
                                key={cat.id}
                                href={`/products?category=${cat.slug}`}
                                className={`shrink-0 whitespace-nowrap py-3 transition-colors ${
                                    isActive
                                        ? 'border-b-2 border-emerald-400 font-semibold text-emerald-400'
                                        : 'hover:text-white'
                                }`}
                            >
                                {cat.name}
                            </Link>
                        );
                    })}
                </div>
            </nav>

            <AuthModal open={authModalOpen} initialMode={authModalMode} onOpenChange={setAuthModalOpen} />
        </header>
    );
}
