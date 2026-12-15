import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import axios from 'axios';
import {
    Trash2,
    ArrowRight,
    ArrowLeft,
    ShoppingBag,
    Tag,
    X,
    ShieldCheck,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/shared/EmptyState';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { useToast } from '@/components/shared/ToastProvider';
import { formatPrice, formatVariantLabel } from '@/lib/utils';
import type { Cart as CartType } from '@/types';

interface CartProps {
    cart: CartType;
}

export default function Cart({ cart: initialCart }: CartProps) {
    const [cart, setCart] = useState<CartType>(initialCart);
    const [couponCode, setCouponCode] = useState(initialCart.coupon_code ?? '');
    const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
    const [removingItemId, setRemovingItemId] = useState<number | null>(null);
    const [couponBusy, setCouponBusy] = useState(false);
    const { toast } = useToast();

    const syncCartState = (nextCart: CartType) => {
        setCart(nextCart);
        if (typeof window !== 'undefined' && typeof nextCart?.items_count === 'number') {
            window.dispatchEvent(
                new CustomEvent('voxcart:cart-updated', { detail: { items_count: nextCart.items_count } })
            );
        }
    };

    const updateQty = async (itemId: number, quantity: number) => {
        setUpdatingItemId(itemId);
        try {
            const res = await axios.patch(`/cart-api/items/${itemId}`, { quantity });
            syncCartState(res.data.data ?? res.data);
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
            syncCartState(res.data.data ?? res.data);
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
            syncCartState(res.data.data ?? res.data);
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
            syncCartState(res.data.data ?? res.data);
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

    return (
        <AppLayout title="Shopping Cart" cartCount={cart.items_count}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                <Breadcrumb className="mb-3" items={[{ label: 'Shopping Cart' }]} />
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-xl font-bold text-foreground sm:text-2xl">Shopping Cart</h1>
                        <span className="text-sm text-muted-foreground">({cart.items_count} items)</span>
                    </div>
                    <Link
                        href="/products"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" /> Continue Shopping
                    </Link>
                </div>

                {cart.items.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBag}
                        title="Your cart is empty"
                        description="Explore our catalog or ask the voice assistant to add products for you."
                        actionLabel="Browse Products"
                        onAction={() => (window.location.href = '/products')}
                    />
                ) : (
                    <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs divide-y divide-border lg:col-span-8">
                            {cart.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col gap-4 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:p-5"
                                >
                                    <div className="flex items-center gap-3.5 flex-1 min-w-0">
                                        <Link
                                            href={`/products/${item.slug}`}
                                            className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-slate-100 sm:h-24 sm:w-24"
                                        >
                                            {item.image_url ? (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <span className="text-[11px] text-muted-foreground">No img</span>
                                            )}
                                        </Link>

                                        <div className="min-w-0 flex-1 space-y-1">
                                            <Link
                                                href={`/products/${item.slug}`}
                                                className="line-clamp-2 text-sm font-semibold text-foreground hover:text-primary sm:text-base"
                                            >
                                                {item.name}
                                            </Link>
                                            {formatVariantLabel(item.variant_name, item.variant_attributes) && (
                                                <p className="text-xs text-muted-foreground">
                                                    {formatVariantLabel(item.variant_name, item.variant_attributes)}
                                                </p>
                                            )}
                                            <p className="font-mono text-xs text-muted-foreground sm:text-sm">
                                                Unit: <span className="font-semibold text-foreground">{formatPrice(item.unit_price)}</span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 border-t border-border pt-3 sm:border-t-0 sm:pt-0">
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                disabled={updatingItemId === item.id}
                                                onClick={() => updateQty(item.id, item.quantity - 1)}
                                                aria-label="Decrease quantity"
                                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                -
                                            </button>
                                            <span className="flex h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-slate-50 px-2 font-mono text-sm font-bold text-foreground">
                                                {item.quantity}
                                            </span>
                                            <button
                                                type="button"
                                                disabled={updatingItemId === item.id}
                                                onClick={() => updateQty(item.id, item.quantity + 1)}
                                                aria-label="Increase quantity"
                                                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-card text-sm font-semibold text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                +
                                            </button>
                                        </div>

                                        <div className="text-right sm:min-w-24">
                                            <p className="font-mono text-sm font-bold text-foreground sm:text-base">
                                                {formatPrice(item.line_total)}
                                            </p>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={removingItemId === item.id}
                                            onClick={() => removeItem(item.id)}
                                            aria-label="Remove item"
                                            className="h-9 gap-1 border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 hover:text-rose-800"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                            <span className="sm:hidden">Remove</span>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <aside className="lg:col-span-4">
                            <div className="sticky top-24 space-y-5 rounded-2xl border border-border bg-card p-6 shadow-xs">
                                <div className="flex items-center justify-between border-b border-border pb-3">
                                    <h2 className="text-base font-bold text-foreground">Order Summary</h2>
                                    <span className="text-xs text-muted-foreground">{cart.items_count} item(s)</span>
                                </div>

                                <form onSubmit={applyCoupon} className="flex items-center gap-2">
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

                                <dl className="space-y-2 border-t border-border pt-4 text-sm">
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
                                    <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
                                        <dt>Total</dt>
                                        <dd className="font-mono text-primary">{formatPrice(cart.grand_total)}</dd>
                                    </div>
                                </dl>

                                <Link href="/checkout" className="block">
                                    <Button className="animate-buy-now-jump w-full cursor-pointer" size="lg">
                                        Proceed to Checkout
                                        <ArrowRight className="h-4 w-4" />
                                    </Button>
                                </Link>

                                <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                    Stock &amp; pricing verified securely on checkout
                                </p>
                            </div>
                        </aside>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
