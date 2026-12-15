import React, { useCallback, useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import {
    X,
    Trash2,
    ShoppingBag,
    Tag,
    ArrowRight,
    ShieldCheck,
    Loader2,
    Maximize2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/shared/EmptyState';
import { useToast } from '@/components/shared/ToastProvider';
import { formatPrice, formatVariantLabel } from '@/lib/utils';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
import type { Cart as CartType } from '@/types';

interface CartModalProps {
    open: boolean;
    onClose: () => void;
}

export function CartModal({ open, onClose }: CartModalProps) {
    const [cart, setCart] = useState<CartType | null>(null);
    const [loading, setLoading] = useState(false);
    const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
    const [removingItemId, setRemovingItemId] = useState<number | null>(null);
    const [couponBusy, setCouponBusy] = useState(false);
    const [couponCode, setCouponCode] = useState('');
    const { toast } = useToast();
    useLockBodyScroll(open);

    const syncCartState = useCallback((nextCart: CartType) => {
        setCart(nextCart);
        setCouponCode(nextCart.coupon_code ?? '');
        if (typeof window !== 'undefined' && typeof nextCart?.items_count === 'number') {
            window.dispatchEvent(
                new CustomEvent('voxcart:cart-updated', { detail: { items_count: nextCart.items_count } })
            );
        }
    }, []);

    const fetchCart = useCallback(async () => {
        setLoading(true);
        try {
            const res = await axios.get('/cart-api');
            const data: CartType = res.data?.data ?? res.data;
            setCart(data);
            setCouponCode(data.coupon_code ?? '');
        } catch {
            toast('Cart error', 'Could not load your cart.', 'error');
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        if (!open) return;
        fetchCart();
    }, [open, fetchCart]);

    useEffect(() => {
        if (!open || typeof window === 'undefined') return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    const updateQty = async (itemId: number, quantity: number) => {
        setUpdatingItemId(itemId);
        try {
            const res = await axios.patch(`/cart-api/items/${itemId}`, { quantity });
            syncCartState(res.data?.data ?? res.data);
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not update quantity.'
                : 'Update failed.';
            toast('Cart error', msg, 'error');
        } finally {
            setUpdatingItemId(null);
        }
    };

    const removeItem = async (itemId: number) => {
        setRemovingItemId(itemId);
        try {
            const res = await axios.delete(`/cart-api/items/${itemId}`);
            syncCartState(res.data?.data ?? res.data);
            toast('Removed', 'Item removed from cart.', 'info');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not remove item.'
                : 'Could not remove item.';
            toast('Cart error', msg, 'error');
        } finally {
            setRemovingItemId(null);
        }
    };

    const applyCoupon = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!couponCode.trim()) return;
        setCouponBusy(true);
        try {
            const res = await axios.post('/cart-api/coupon', { coupon_code: couponCode });
            syncCartState(res.data?.data ?? res.data);
            toast('Coupon applied', 'Discount updated.', 'success');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Invalid coupon.'
                : 'Invalid coupon.';
            toast('Coupon error', msg, 'error');
        } finally {
            setCouponBusy(false);
        }
    };

    const removeCoupon = async () => {
        setCouponBusy(true);
        try {
            const res = await axios.delete('/cart-api/coupon');
            syncCartState(res.data?.data ?? res.data);
            setCouponCode('');
            toast('Coupon removed', 'Coupon discount has been removed.', 'info');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not remove coupon.'
                : 'Could not remove coupon.';
            toast('Coupon error', msg, 'error');
        } finally {
            setCouponBusy(false);
        }
    };

    const items = cart?.items ?? [];
    const itemsCount = cart?.items_count ?? 0;

    return (
        <div
            className={`fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-2xs transition-opacity duration-300 ease-out print:hidden ${
                open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
            }`}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-hidden={!open}
            aria-label="Shopping Cart"
        >
            <div
                className={`flex h-full w-full max-w-md flex-col bg-card text-foreground shadow-2xl transition-transform duration-300 ease-out ${
                    open ? 'translate-x-0' : 'translate-x-full'
                }`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-border px-4 py-3.5 sm:px-5">
                    <div className="flex items-center gap-2">
                        <ShoppingBag className="h-5 w-5 text-primary" />
                        <h2 className="text-base font-bold sm:text-lg">Shopping Cart</h2>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {itemsCount}
                        </span>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                router.visit('/cart');
                            }}
                            className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            title="Expand to full cart page"
                            aria-label="Expand to full cart page"
                        >
                            <Maximize2 className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            aria-label="Close cart"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
                    {loading && !cart ? (
                        <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                            Loading cart...
                        </div>
                    ) : items.length === 0 ? (
                        <EmptyState
                            icon={ShoppingBag}
                            title="Your cart is empty"
                            description="Explore our catalog or ask the voice assistant to add products for you."
                            actionLabel="Browse Products"
                            onAction={() => {
                                onClose();
                                router.visit('/products');
                            }}
                        />
                    ) : (
                        <div className="space-y-3">
                            {items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex gap-3 rounded-xl border border-border bg-background p-3"
                                >
                                    <Link
                                        href={`/products/${item.slug}`}
                                        onClick={onClose}
                                        className="flex h-18 w-18 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-slate-100"
                                    >
                                        {item.image_url ? (
                                            <img
                                                src={item.image_url}
                                                alt={item.name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <span className="text-[10px] text-muted-foreground">No img</span>
                                        )}
                                    </Link>

                                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <Link
                                                    href={`/products/${item.slug}`}
                                                    onClick={onClose}
                                                    className="line-clamp-1 text-sm font-semibold text-foreground hover:text-primary"
                                                >
                                                    {item.name}
                                                </Link>
                                                {formatVariantLabel(item.variant_name, item.variant_attributes) && (
                                                    <p className="text-xs leading-relaxed text-muted-foreground break-words">
                                                        {formatVariantLabel(item.variant_name, item.variant_attributes)}
                                                    </p>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                disabled={removingItemId === item.id}
                                                onClick={() => removeItem(item.id)}
                                                aria-label={`Remove ${item.name}`}
                                                className="cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>

                                        <div className="mt-2 flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    disabled={updatingItemId === item.id}
                                                    onClick={() => updateQty(item.id, item.quantity - 1)}
                                                    aria-label="Decrease quantity"
                                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-xs font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    -
                                                </button>
                                                <span className="flex h-7 min-w-7 items-center justify-center rounded-md border border-border bg-slate-50 px-1.5 font-mono text-xs font-bold">
                                                    {item.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    disabled={updatingItemId === item.id}
                                                    onClick={() => updateQty(item.id, item.quantity + 1)}
                                                    aria-label="Increase quantity"
                                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-border bg-card text-xs font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    +
                                                </button>
                                            </div>

                                            <span className="font-mono text-sm font-bold text-foreground">
                                                {formatPrice(item.line_total)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {cart && items.length > 0 && (
                    <div className="border-t border-border bg-card px-4 py-4 sm:px-5">
                        <form onSubmit={applyCoupon} className="mb-3 flex items-center gap-2">
                            <Input
                                leftIcon={Tag}
                                value={couponCode}
                                onChange={(e) => setCouponCode(e.target.value)}
                                placeholder="Coupon code (e.g. VOX10)"
                                disabled={Boolean(cart.coupon_code)}
                            />
                            {cart.coupon_code ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={removeCoupon}
                                    disabled={couponBusy}
                                    className="h-10 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <X className="h-4 w-4" />
                                    Remove
                                </Button>
                            ) : (
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={!couponCode.trim() || couponBusy}
                                    className="h-10 shrink-0"
                                >
                                    Apply
                                </Button>
                            )}
                        </form>

                        <dl className="space-y-1.5 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-muted-foreground">Subtotal</dt>
                                <dd className="font-mono font-medium text-foreground">
                                    {formatPrice(cart.subtotal)}
                                </dd>
                            </div>
                            {cart.discount_amount > 0 && (
                                <div className="flex justify-between text-emerald-700">
                                    <dt>Discount ({cart.coupon_code})</dt>
                                    <dd className="font-mono font-medium">
                                        -{formatPrice(cart.discount_amount)}
                                    </dd>
                                </div>
                            )}
                            <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                                <dt>Total</dt>
                                <dd className="font-mono text-primary">{formatPrice(cart.grand_total)}</dd>
                            </div>
                        </dl>

                        <Button
                            type="button"
                            className="animate-buy-now-jump group relative mt-4 w-full cursor-pointer overflow-hidden shadow-md transition-all duration-300 hover:shadow-lg"
                            size="lg"
                            onClick={() => {
                                onClose();
                                router.visit('/checkout');
                            }}
                        >
                            <span>Proceed to Checkout</span>
                            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                        </Button>

                        <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            Stock &amp; pricing verified securely on checkout
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
