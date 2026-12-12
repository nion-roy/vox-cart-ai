import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import axios from 'axios';
import { Trash2, ArrowRight, ShoppingBag, Tag, X } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/shared/EmptyState';
import { useToast } from '@/components/shared/ToastProvider';
import { formatPrice } from '@/lib/utils';
import type { Cart as CartType } from '@/types';

interface CartProps {
    cart: CartType;
}

export default function Cart({ cart: initialCart }: CartProps) {
    const [cart, setCart] = useState<CartType>(initialCart);
    const [couponCode, setCouponCode] = useState(initialCart.coupon_code ?? '');
    const [busy, setBusy] = useState(false);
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
        setBusy(true);
        try {
            const res = await axios.patch(`/api/v1/cart/items/${itemId}`, { quantity });
            syncCartState(res.data.data ?? res.data);
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message ?? 'Could not update quantity.' : 'Update failed.';
            toast('Cart error', msg, 'error');
        } finally {
            setBusy(false);
        }
    };

    const removeItem = async (itemId: number) => {
        setBusy(true);
        try {
            const res = await axios.delete(`/api/v1/cart/items/${itemId}`);
            syncCartState(res.data.data ?? res.data);
            toast('Removed', 'Item removed from cart.', 'info');
        } finally {
            setBusy(false);
        }
    };

    const applyCoupon = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!couponCode.trim()) return;
        setBusy(true);
        try {
            const res = await axios.post('/api/v1/cart/coupon', { coupon_code: couponCode });
            setCart(res.data.data ?? res.data);
            toast('Coupon applied', 'Discount updated.', 'success');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message ?? 'Invalid coupon.' : 'Invalid coupon.';
            toast('Coupon error', msg, 'error');
        } finally {
            setBusy(false);
        }
    };

    const removeCoupon = async () => {
        setBusy(true);
        try {
            const res = await axios.delete('/api/v1/cart/coupon');
            syncCartState(res.data.data ?? res.data);
            setCouponCode('');
            toast('Coupon removed', 'Coupon discount has been removed.', 'info');
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message ?? 'Could not remove coupon.' : 'Could not remove coupon.';
            toast('Coupon error', msg, 'error');
        } finally {
            setBusy(false);
        }
    };

    return (
        <AppLayout title="Shopping Cart" cartCount={cart.items_count}>
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <h1 className="mb-6 text-2xl font-bold text-foreground">Your Shopping Cart</h1>

                {cart.items.length === 0 ? (
                    <EmptyState
                        icon={ShoppingBag}
                        title="Your cart is empty"
                        description="Explore our catalog or ask the voice assistant to add products for you."
                        actionLabel="Browse Products"
                        onAction={() => (window.location.href = '/products')}
                    />
                ) : (
                    <div className="grid gap-8 lg:grid-cols-3">
                        <div className="space-y-4 lg:col-span-2">
                            {cart.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center"
                                >
                                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                                        {item.image_url && (
                                            <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <Link href={`/products/${item.slug}`} className="font-semibold text-foreground hover:text-primary">
                                            {item.name}
                                        </Link>
                                        {item.variant_name && (
                                            <p className="text-xs text-muted-foreground">{item.variant_name}</p>
                                        )}
                                        <p className="mt-1 text-sm font-medium text-foreground">
                                            {formatPrice(item.unit_price)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center rounded-lg border border-border">
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => updateQty(item.id, item.quantity - 1)}
                                                className="px-2.5 py-1 text-sm hover:bg-muted"
                                            >
                                                -
                                            </button>
                                            <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => updateQty(item.id, item.quantity + 1)}
                                                className="px-2.5 py-1 text-sm hover:bg-muted"
                                            >
                                                +
                                            </button>
                                        </div>
                                        <span className="w-24 text-right text-sm font-bold text-foreground">
                                            {formatPrice(item.line_total)}
                                        </span>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            disabled={busy}
                                            onClick={() => removeItem(item.id)}
                                            aria-label="Remove item"
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="space-y-4 rounded-2xl border border-border bg-card p-6 h-fit">
                            <h2 className="text-lg font-semibold text-foreground">Order Summary</h2>
                            <form onSubmit={applyCoupon} className="flex items-center gap-2">
                                <Input
                                    leftIcon={Tag}
                                    value={couponCode}
                                    onChange={(e) => setCouponCode(e.target.value)}
                                    placeholder="Coupon code"
                                    disabled={Boolean(cart.coupon_code)}
                                />
                                {cart.coupon_code ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={removeCoupon}
                                        disabled={busy}
                                        className="h-10 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <X className="h-4 w-4" />
                                        Remove
                                    </Button>
                                ) : (
                                    <Button type="submit" variant="outline" disabled={busy} className="h-10 shrink-0">
                                        Apply
                                    </Button>
                                )}
                            </form>

                            <dl className="space-y-2 border-t border-border pt-4 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-muted-foreground">Subtotal</dt>
                                    <dd className="font-medium">{formatPrice(cart.subtotal)}</dd>
                                </div>
                                {cart.discount_amount > 0 && (
                                    <div className="flex justify-between text-emerald-700">
                                        <dt>Discount ({cart.coupon_code})</dt>
                                        <dd>-{formatPrice(cart.discount_amount)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                                    <dt>Total</dt>
                                    <dd>{formatPrice(cart.grand_total)}</dd>
                                </div>
                            </dl>

                            <Link href="/checkout" className="block">
                                <Button className="w-full" size="lg">
                                    Proceed to Checkout
                                    <ArrowRight className="h-4 w-4" />
                                </Button>
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
