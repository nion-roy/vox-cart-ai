import React, { useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import { Mic, Search, ShoppingBag, User, Menu, X, LogOut, LayoutDashboard, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthModal } from '@/components/auth/AuthModal';
import type { PageProps } from '@/types';

interface HeaderProps {
    onOpenVoice?: () => void;
    onOpenCart?: () => void;
    cartCount?: number;
}

export function Header({ onOpenVoice, onOpenCart, cartCount = 0 }: HeaderProps) {
    const { auth, app } = usePage<PageProps>().props;
    const [searchQuery, setSearchQuery] = useState('');
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [authModalOpen, setAuthModalOpen] = useState(false);
    const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

    const openAuth = (mode: 'login' | 'register') => {
        setAuthModalMode(mode);
        setAuthModalOpen(true);
        setMobileMenuOpen(false);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/products', { q: searchQuery });
    };

    return (
        <header className="sticky top-0 z-40 border-b border-border bg-card print:hidden">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <div className="flex items-center gap-6">
                    <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight text-foreground">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                            <Mic className="h-5 w-5" />
                        </span>
                        <span className="text-lg">{app.name}</span>
                    </Link>

                    <nav className="hidden items-center gap-5 text-sm font-medium text-muted-foreground md:flex">
                        <Link href="/products" className="transition-colors hover:text-foreground">
                            Catalog
                        </Link>
                        <Link href="/products?featured=1" className="transition-colors hover:text-foreground">
                            Featured
                        </Link>
                        {auth.user && (
                            <Link href="/orders" className="transition-colors hover:text-foreground">
                                My Orders
                            </Link>
                        )}
                        {auth.user?.is_admin && (
                            <Link href="/admin" className="text-primary transition-colors hover:text-primary/80">
                                Admin
                            </Link>
                        )}
                    </nav>
                </div>

                <form onSubmit={handleSearch} className="hidden max-w-md flex-1 items-center gap-2 lg:flex">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search products or ask by voice..."
                            className="pl-9 pr-11"
                            aria-label="Search products"
                        />
                        {onOpenVoice && (
                            <button
                                type="button"
                                onClick={onOpenVoice}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-primary hover:bg-accent"
                                title="Voice Search (Bangla & English)"
                                aria-label="Open voice shopping assistant"
                            >
                                <Mic className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </form>

                <div className="flex items-center gap-2">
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

                    {auth.user ? (
                        <div className="hidden items-center gap-2 sm:flex">
                            <Link href={auth.user.is_admin ? '/admin' : '/orders'}>
                                <Button variant="ghost" size="sm" className="gap-1.5">
                                    {auth.user.is_admin ? <LayoutDashboard className="h-4 w-4" /> : <User className="h-4 w-4" />}
                                    <span className="max-w-[110px] truncate">{auth.user.name}</span>
                                </Button>
                            </Link>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => router.post('/logout')}
                                title="Log out"
                                aria-label="Log out"
                            >
                                <LogOut className="h-4 w-4" />
                            </Button>
                        </div>
                    ) : (
                        <div className="hidden items-center gap-2 sm:flex">
                            <Button variant="ghost" size="sm" onClick={() => openAuth('login')}>
                                Sign in
                            </Button>
                            <Button size="sm" onClick={() => openAuth('register')}>
                                Create account
                            </Button>
                        </div>
                    )}

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="md:hidden"
                        onClick={() => setMobileMenuOpen((v) => !v)}
                        aria-label="Toggle navigation menu"
                    >
                        {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </Button>
                </div>
            </div>

            {mobileMenuOpen && (
                <div className="border-t border-border bg-card px-4 py-4 md:hidden">
                    <form onSubmit={handleSearch} className="mb-4 flex gap-2">
                        <Input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search products..."
                        />
                        <Button type="submit" size="sm">
                            Go
                        </Button>
                    </form>
                    <div className="flex flex-col gap-2 text-sm font-medium">
                        <Link href="/products" className="rounded-lg px-3 py-2 hover:bg-muted">
                            Catalog
                        </Link>
                        {auth.user ? (
                            <>
                                <Link href="/orders" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted">
                                    <Package className="h-4 w-4" />
                                    My Orders
                                </Link>
                                {auth.user.is_admin && (
                                    <Link href="/admin" className="rounded-lg px-3 py-2 text-primary hover:bg-muted">
                                        Admin Panel
                                    </Link>
                                )}
                                <button
                                    type="button"
                                    onClick={() => router.post('/logout')}
                                    className="rounded-lg px-3 py-2 text-left text-destructive hover:bg-muted"
                                >
                                    Sign out
                                </button>
                            </>
                        ) : (
                            <div className="flex gap-2 pt-2">
                                <Button variant="outline" className="flex-1" onClick={() => openAuth('login')}>
                                    Sign in
                                </Button>
                                <Button className="flex-1" onClick={() => openAuth('register')}>
                                    Register
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            )}
            <AuthModal open={authModalOpen} initialMode={authModalMode} onOpenChange={setAuthModalOpen} />
        </header>
    );
}
