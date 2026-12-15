import React, { useCallback, useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import { X, Heart, Trash2, ShoppingCart, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/EmptyState';
import { useToast } from '@/components/shared/ToastProvider';
import { formatPrice } from '@/lib/utils';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
import { readWishlistItems, writeWishlist, type WishlistItem } from '@/lib/wishlist';

interface WishlistModalProps {
    open: boolean;
    onClose: () => void;
}

export function WishlistModal({ open, onClose }: WishlistModalProps) {
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [addingId, setAddingId] = useState<number | null>(null);
    const { toast } = useToast();
    useLockBodyScroll(open);

    const loadItems = useCallback(() => {
        setItems(readWishlistItems());
    }, []);

    useEffect(() => {
        loadItems();
        if (typeof window === 'undefined') return;
        window.addEventListener('voxcart:wishlist-updated', loadItems);
        return () => window.removeEventListener('voxcart:wishlist-updated', loadItems);
    }, [loadItems]);

    useEffect(() => {
        if (open) loadItems();
    }, [open, loadItems]);

    useEffect(() => {
        if (!open || typeof window === 'undefined') return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    const removeFromWishlist = (id: number) => {
        const nextItems = items.filter((item) => item.id !== id);
        setItems(nextItems);
        writeWishlist(nextItems);
        toast('Removed', 'Removed from wishlist.', 'info');
    };

    const clearWishlist = () => {
        setItems([]);
        writeWishlist([]);
        toast('Cleared', 'Wishlist cleared.', 'info');
    };

    const handleMoveToCart = async (item: WishlistItem) => {
        if (item.available_stock <= 0 || addingId === item.id) return;
        setAddingId(item.id);
        try {
            const res = await axios.post('/cart-api/items', {
                product_id: item.id,
                product_variant_id: item.default_variant_id ?? null,
                quantity: 1,
            });
            const updatedCart = res.data?.data ?? res.data;
            if (typeof window !== 'undefined') {
                window.dispatchEvent(
                    new CustomEvent('voxcart:cart-updated', {
                        detail:
                            typeof updatedCart?.items_count === 'number'
                                ? { items_count: updatedCart.items_count }
                                : { delta: 1 },
                    })
                );
                onClose();
                window.dispatchEvent(new CustomEvent('voxcart:open-cart'));
            }
            toast('Added to cart', `${item.name} added to your cart.`, 'success');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not add item.'
                : 'Could not add item.';
            toast('Cart error', msg, 'error');
        } finally {
            setAddingId(null);
        }
    };

    return (
        <div
            className={`fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-2xs transition-opacity duration-300 ease-out print:hidden ${
                open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
            }`}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-hidden={!open}
            aria-label="Wishlist"
        >
            <div
                className={`flex h-full w-full max-w-md flex-col bg-card text-foreground shadow-2xl transition-transform duration-300 ease-out ${
                    open ? 'translate-x-0' : 'translate-x-full'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-border px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-2">
                        <Heart className="h-5 w-5 fill-red-500 text-red-500" />
                        <h2 className="text-base font-bold sm:text-lg">Wishlist</h2>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {items.length}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close wishlist"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                    {items.length === 0 ? (
                        <EmptyState
                            icon={Heart}
                            title="Your wishlist is empty"
                            description="Tap the heart icon on any product to save it here for later."
                            actionLabel="Browse Products"
                            onAction={() => {
                                onClose();
                                router.visit('/products');
                            }}
                        />
                    ) : (
                        <div className="space-y-3">
                            {items.map((item) => {
                                const effectivePrice =
                                    item.sale_price && item.sale_price < item.price
                                        ? item.sale_price
                                        : item.price;
                                return (
                                    <div
                                        key={item.id}
                                        className="flex gap-3 rounded-xl border border-border bg-background p-3"
                                    >
                                        <Link
                                            href={`/products/${item.slug}`}
                                            onClick={onClose}
                                            className="h-18 w-18 shrink-0 overflow-hidden rounded-lg border border-border bg-slate-100"
                                        >
                                            <img
                                                src={item.primary_image || '/images/product-placeholder.svg'}
                                                alt={item.name}
                                                className="h-full w-full object-cover"
                                            />
                                        </Link>

                                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    {item.category_name && (
                                                        <p className="truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                                                            {item.category_name}
                                                        </p>
                                                    )}
                                                    <Link
                                                        href={`/products/${item.slug}`}
                                                        onClick={onClose}
                                                        className="line-clamp-1 text-sm font-semibold text-foreground hover:text-primary"
                                                    >
                                                        {item.name}
                                                    </Link>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeFromWishlist(item.id)}
                                                    aria-label={`Remove ${item.name} from wishlist`}
                                                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>

                                            <div className="mt-2 flex items-center justify-between gap-2">
                                                <span className="font-mono text-sm font-bold text-foreground">
                                                    {formatPrice(effectivePrice)}
                                                </span>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={item.available_stock <= 0 || addingId === item.id}
                                                    onClick={() => handleMoveToCart(item)}
                                                    className="h-8 px-2.5 text-xs"
                                                >
                                                    {addingId === item.id ? (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    ) : (
                                                        <ShoppingCart className="h-3.5 w-3.5" />
                                                    )}
                                                    {item.available_stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {items.length > 0 && (
                    <div className="border-t border-border bg-card px-4 py-3.5 sm:px-5">
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full"
                            onClick={clearWishlist}
                        >
                            Clear Wishlist
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
