import React, { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Home,
    Menu,
    ShoppingBag,
    Search,
    User,
    X,
    ChevronRight,
    FolderTree,
    Tag,
    Mic,
} from 'lucide-react';
import type { PageProps } from '@/types';

export function MobileBottomNav() {
    const { url, props } = usePage<PageProps>();
    const { auth, app, nav_categories = [], nav_brands = [] } = props;
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoriesOpen, setCategoriesOpen] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const onOpenCategories = () => setCategoriesOpen(true);
        window.addEventListener('voxcart:open-categories', onOpenCategories);
        return () => window.removeEventListener('voxcart:open-categories', onOpenCategories);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        window.dispatchEvent(new CustomEvent('voxcart:mobile-search', { detail: { open: searchOpen } }));
    }, [searchOpen]);

    useEffect(() => {
        const queryString = url.split('?')[1] ?? '';
        const params = new URLSearchParams(queryString);
        const qVal = params.get('q') ?? '';
        setSearchQuery(qVal);
    }, [url]);

    useEffect(() => {
        if (!categoriesOpen || typeof window === 'undefined') return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setCategoriesOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [categoriesOpen]);

    const currentPath = url.split('?')[0];
    const isHome = currentPath === '/';
    const isShop = currentPath.startsWith('/products');
    const isAccount =
        currentPath.startsWith('/orders') ||
        currentPath.startsWith('/account') ||
        currentPath.startsWith('/admin');

    const handleAccountClick = () => {
        if (auth.user) {
            router.visit(auth.user.is_admin ? '/admin/dashboard' : '/orders');
            return;
        }
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('voxcart:open-auth', { detail: { mode: 'login' } }));
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/products',
            searchQuery.trim() ? { q: searchQuery.trim() } : {},
            { preserveState: true }
        );
    };

    return (
        <>
            {/* Left-Side Categories & Brands Drawer */}
            <div
                className={`fixed inset-0 z-50 flex bg-black/50 backdrop-blur-2xs transition-opacity duration-300 ease-out md:hidden print:hidden ${
                    categoriesOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
                }`}
                onClick={() => setCategoriesOpen(false)}
                aria-hidden={!categoriesOpen}
            >
                <aside
                    className={`flex h-full w-76 max-w-[82vw] flex-col bg-card text-foreground shadow-2xl transition-transform duration-300 ease-out ${
                        categoriesOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Categories and brands"
                >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
                        <Link
                            href="/"
                            onClick={() => setCategoriesOpen(false)}
                            className="flex items-center gap-2 font-bold tracking-tight text-foreground"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                                <Mic className="h-4 w-4" />
                            </span>
                            <span className="text-base">{app.name}</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setCategoriesOpen(false)}
                            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                            aria-label="Close menu"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
                        <div>
                            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                <FolderTree className="h-3.5 w-3.5" />
                                <span>Categories</span>
                            </div>
                            <div className="space-y-1">
                                <Link
                                    href="/products"
                                    onClick={() => setCategoriesOpen(false)}
                                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-muted"
                                >
                                    <span>All Products</span>
                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                </Link>
                                <Link
                                    href="/products?featured=1"
                                    onClick={() => setCategoriesOpen(false)}
                                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-muted"
                                >
                                    <span>Featured Deals</span>
                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                </Link>
                                {nav_categories.map((cat) => (
                                    <Link
                                        key={cat.id}
                                        href={`/products?category=${cat.slug}`}
                                        onClick={() => setCategoriesOpen(false)}
                                        className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-foreground hover:bg-muted"
                                    >
                                        <span>{cat.name}</span>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    </Link>
                                ))}
                            </div>
                        </div>

                        {nav_brands.length > 0 && (
                            <div className="border-t border-border pt-4">
                                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    <Tag className="h-3.5 w-3.5" />
                                    <span>Brands</span>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {nav_brands.map((brand) => (
                                        <Link
                                            key={brand.id}
                                            href={`/products?brand=${brand.slug}`}
                                            onClick={() => setCategoriesOpen(false)}
                                            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary hover:text-primary"
                                        >
                                            {brand.name}
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="border-t border-border bg-muted/20 px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-muted-foreground">
                            <Link
                                href="/about"
                                onClick={() => setCategoriesOpen(false)}
                                className="hover:text-foreground"
                            >
                                About Us
                            </Link>
                            <Link
                                href="/contact"
                                onClick={() => setCategoriesOpen(false)}
                                className="hover:text-foreground"
                            >
                                Contact Us
                            </Link>
                            <Link
                                href="/blog"
                                onClick={() => setCategoriesOpen(false)}
                                className="hover:text-foreground"
                            >
                                Blog
                            </Link>
                            <Link
                                href="/orders"
                                onClick={() => setCategoriesOpen(false)}
                                className="hover:text-foreground"
                            >
                                Track Order
                            </Link>
                        </div>
                    </div>
                </aside>
            </div>

            {/* Persistent Mobile Search Bar above Bottom Nav */}
            {searchOpen && (
                <div className="fixed inset-x-0 bottom-16 z-40 border-t border-zinc-800 bg-zinc-900 p-3 shadow-xl md:hidden print:hidden">
                    <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                            <input
                                type="search"
                                autoFocus
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search products..."
                                className="h-10 w-full rounded-lg border border-zinc-700 bg-zinc-800 pl-9 pr-3 text-sm text-white placeholder:text-zinc-400 focus:border-white focus:outline-none"
                            />
                        </div>
                        <button
                            type="submit"
                            className="h-10 rounded-lg bg-white px-4 text-xs font-semibold text-zinc-900"
                        >
                            Go
                        </button>
                        <button
                            type="button"
                            onClick={() => setSearchOpen(false)}
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:text-white"
                            aria-label="Close search"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </form>
                </div>
            )}

            <nav
                aria-label="Mobile bottom navigation"
                className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-zinc-900 text-zinc-400 md:hidden print:hidden"
            >
                <div className="grid h-16 grid-cols-5">
                    <Link
                        href="/"
                        className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                            isHome ? 'text-white' : 'hover:text-zinc-200'
                        }`}
                    >
                        <Home className="h-5 w-5" />
                        <span>Home</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => setCategoriesOpen(true)}
                        className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium tracking-wide uppercase transition-colors ${
                            categoriesOpen ? 'text-white' : 'hover:text-zinc-200'
                        }`}
                    >
                        <Menu className="h-5 w-5" />
                        <span>CATEGORIES</span>
                    </button>

                    <Link
                        href="/products"
                        className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                            isShop ? 'text-white' : 'hover:text-zinc-200'
                        }`}
                    >
                        <ShoppingBag className="h-5 w-5" />
                        <span>Shop</span>
                    </Link>

                    <button
                        type="button"
                        onClick={() => setSearchOpen((prev) => !prev)}
                        className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                            searchOpen ? 'text-white' : 'hover:text-zinc-200'
                        }`}
                    >
                        <Search className="h-5 w-5" />
                        <span>Search</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleAccountClick}
                        className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                            isAccount ? 'text-white' : 'hover:text-zinc-200'
                        }`}
                    >
                        <User className="h-5 w-5" />
                        <span>Account</span>
                    </button>
                </div>
            </nav>
        </>
    );
}
