import React from 'react';
import { usePage } from '@inertiajs/react';
import { QrCodeSvg } from '@/components/shared/QrCodeSvg';
import { formatPrice } from '@/lib/utils';
import type { PageProps } from '@/types';

export interface InvoiceOrder {
    id: number;
    order_number: string;
    customer_name: string;
    customer_email?: string | null;
    customer_phone: string;
    status: string;
    payment_status: string;
    payment_method: string;
    subtotal: number;
    discount_amount: number;
    shipping_charge: number;
    grand_total: number;
    created_at: string;
    items: Array<{
        id: number;
        product_id?: number | null;
        product_slug?: string | null;
        product?: { id: number; slug: string } | null;
        product_name: string;
        variant_name?: string | null;
        unit_price: number;
        quantity: number;
        line_total: number;
    }>;
    addresses?: Array<{
        type: string;
        recipient_name: string;
        phone: string;
        address_line_1: string;
        area?: string | null;
        district?: string | null;
        city: string;
    }>;
}

export function OrderInvoice({ order }: { order: InvoiceOrder }) {
    const { app } = usePage<PageProps>().props;
    const shippingAddr = order.addresses?.[0];

    const formattedDate = order.created_at
        ? new Date(order.created_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
          })
        : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

    const addressParts = shippingAddr
        ? [shippingAddr.address_line_1, shippingAddr.district, shippingAddr.city, shippingAddr.area]
              .filter(Boolean)
              .filter((v, idx, arr) => arr.indexOf(v) === idx)
        : [];

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 print:rounded-none print:border-0">
            {/* Simple Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-6 py-6 sm:flex-row sm:items-start sm:px-8">
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-900">{app.name}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Official Order Invoice</p>
                </div>
                <div className="text-left sm:text-right">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Invoice</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-slate-900">#{order.order_number}</div>
                    <div className="mt-0.5 text-xs text-slate-500">Date: {formattedDate}</div>
                </div>
            </div>

            {/* Customer & Order Meta */}
            <div className="grid gap-6 border-b border-slate-200 px-6 py-5 text-xs sm:grid-cols-2 sm:px-8">
                <div className="space-y-1">
                    <p className="font-semibold uppercase tracking-wider text-slate-500">Customer &amp; Delivery</p>
                    <p className="pt-1 text-sm font-semibold text-slate-900">{order.customer_name}</p>
                    <p className="font-mono text-slate-700">{shippingAddr?.phone || order.customer_phone}</p>
                    {order.customer_email && <p className="text-slate-600">{order.customer_email}</p>}
                    {addressParts.length > 0 && (
                        <p className="text-slate-600">{addressParts.join(', ')}</p>
                    )}
                </div>

                <div className="space-y-1 sm:text-right">
                    <p className="font-semibold uppercase tracking-wider text-slate-500">Order Summary</p>
                    <p className="pt-1 text-slate-700">
                        Order Status: <span className="font-semibold capitalize text-slate-900">{order.status.replace(/_/g, ' ')}</span>
                    </p>
                    <p className="text-slate-700">
                        Payment Method: <span className="font-semibold uppercase text-slate-900">{order.payment_method}</span>
                    </p>
                    <p className="text-slate-700">
                        Payment Status: <span className="font-semibold capitalize text-slate-900">{order.payment_status}</span>
                    </p>
                </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto px-6 py-5 sm:px-8">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <th className="w-10 pb-2.5">#</th>
                            <th className="pb-2.5">Item</th>
                            <th className="pb-2.5 text-right">Unit Price</th>
                            <th className="pb-2.5 text-center">Qty</th>
                            <th className="pb-2.5 text-right">Total</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {order.items.map((item, idx) => (
                            <tr key={item.id}>
                                <td className="py-3 font-mono text-xs text-slate-500">{idx + 1}</td>
                                <td className="py-3">
                                    <div className="font-medium text-slate-900">{item.product_name}</div>
                                    {item.variant_name && (
                                        <div className="text-xs text-slate-500">{item.variant_name}</div>
                                    )}
                                </td>
                                <td className="py-3 text-right font-mono text-xs text-slate-600">
                                    {formatPrice(item.unit_price, app.currencySymbol)}
                                </td>
                                <td className="py-3 text-center font-mono text-xs text-slate-700">{item.quantity}</td>
                                <td className="py-3 text-right font-mono font-medium text-slate-900">
                                    {formatPrice(item.line_total, app.currencySymbol)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Totals */}
                <div className="mt-5 flex justify-end border-t border-slate-200 pt-4">
                    <dl className="w-full max-w-xs space-y-1.5 text-sm">
                        <div className="flex justify-between text-slate-600">
                            <dt>Subtotal</dt>
                            <dd className="font-mono text-slate-900">{formatPrice(order.subtotal, app.currencySymbol)}</dd>
                        </div>
                        {order.discount_amount > 0 && (
                            <div className="flex justify-between text-slate-600">
                                <dt>Discount</dt>
                                <dd className="font-mono text-slate-900">-{formatPrice(order.discount_amount, app.currencySymbol)}</dd>
                            </div>
                        )}
                        <div className="flex justify-between text-slate-600">
                            <dt>Shipping</dt>
                            <dd className="font-mono text-slate-900">{formatPrice(order.shipping_charge, app.currencySymbol)}</dd>
                        </div>
                        <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-slate-900">
                            <dt>Grand Total</dt>
                            <dd className="font-mono">{formatPrice(order.grand_total, app.currencySymbol)}</dd>
                        </div>
                    </dl>
                </div>
            </div>

            {/* Minimal Footer with Company QR */}
            <div className="flex items-center justify-between gap-4 border-t border-slate-200 px-6 py-4 text-xs text-slate-500 sm:px-8">
                <div>
                    <div className="font-semibold text-slate-700">{app.name}</div>
                    <div>Thank you for shopping with {app.name}. Scan QR to verify invoice.</div>
                </div>
                <QrCodeSvg
                    value={(() => {
                        const origin = typeof window !== 'undefined' ? window.location.origin : '';
                        const firstItem = order.items?.[0];
                        const slug = firstItem?.product_slug ?? firstItem?.product?.slug;
                        if (slug) {
                            return `${origin}/products/${slug}`;
                        }
                        return `${origin}/products?search=${encodeURIComponent(firstItem?.product_name ?? order.order_number)}`;
                    })()}
                    size={56}
                    className="shrink-0 border border-slate-200"
                />
            </div>
        </div>
    );
}
