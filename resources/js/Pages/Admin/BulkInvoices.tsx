import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { type InvoiceOrder } from '@/components/shared/OrderInvoice';
import { QrCodeSvg } from '@/components/shared/QrCodeSvg';
import { formatPrice } from '@/lib/utils';
import type { PageProps } from '@/types';

export default function BulkInvoices({ orders }: { orders: InvoiceOrder[] }) {
    const { app } = usePage<PageProps>().props;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';

    return (
        <AdminLayout
            title={`Print Labels / Invoices (${orders.length})`}
            subtitle="3 × 4 inches (75 × 100 mm) thermal label & multi-invoice print"
            headerActions={
                <div className="flex items-center gap-2 print:hidden">
                    <Link href="/admin/orders">
                        <Button variant="outline">
                            <ArrowLeft />
                            Back to Orders
                        </Button>
                    </Link>
                    <Button type="button" onClick={() => window.print()}>
                        <Printer />
                        Print All ({orders.length})
                    </Button>
                </div>
            }
        >
            <style>{`
                @media print {
                    @page {
                        size: 75mm 100mm;
                        margin: 0;
                    }
                    html, body {
                        width: 75mm !important;
                        height: auto !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: #ffffff !important;
                    }
                }
            `}</style>

            <div className="mx-auto flex flex-col items-center gap-6 py-2 print:m-0 print:block print:gap-0 print:p-0">
                {orders.map((order, idx) => {
                    const shippingAddr = order.addresses?.[0];
                    const addressParts = shippingAddr
                        ? [shippingAddr.address_line_1, shippingAddr.district, shippingAddr.city, shippingAddr.area]
                            .filter(Boolean)
                            .filter((v, i, arr) => arr.indexOf(v) === i)
                        : [];

                    const formattedDate = order.created_at
                        ? new Date(order.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                        })
                        : '';

                    const isPaid = order.payment_status === 'paid';
                    const firstItem = order.items?.[0];
                    const firstSlug = firstItem?.product_slug ?? firstItem?.product?.slug;
                    const qrValue = firstSlug
                        ? `${origin}/products/${firstSlug}`
                        : `${origin}/products?search=${encodeURIComponent(firstItem?.product_name ?? order.order_number)}`;

                    return (
                        <div
                            key={order.id}
                            className={`flex w-[75mm] min-h-[98mm] flex-col justify-between rounded-lg border border-slate-300 bg-white p-3 text-[10px] leading-snug text-slate-900 shadow-xs print:m-0 print:h-[98mm] print:max-h-[98mm] print:w-[75mm] print:overflow-hidden print:rounded-none print:border-0 print:p-[3.5mm] print:shadow-none ${idx < orders.length - 1 ? 'break-after-page' : ''
                                }`}
                        >
                            <div>
                                {/* Store & Invoice Header */}
                                <div className="flex items-start justify-between border-b border-slate-300 pb-1.5">
                                    <div>
                                        <div className="text-[12px] font-extrabold uppercase tracking-tight">
                                            {app.name}
                                        </div>
                                        <div className="text-[9px] text-slate-500">{formattedDate}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-[8px] font-bold uppercase text-slate-500">Invoice</div>
                                        <div className="font-mono text-[10px] font-extrabold">
                                            #{order.order_number}
                                        </div>
                                    </div>
                                </div>

                                {/* Customer & Shipping Info */}
                                <div className="border-b border-dashed border-slate-300 py-1.5">
                                    <div className="font-bold text-slate-900">{order.customer_name}</div>
                                    <div className="font-mono text-[10px] font-semibold text-slate-800">
                                        {order.customer_phone}
                                    </div>
                                    {addressParts.length > 0 && (
                                        <div className="mt-0.5 text-[9px] text-slate-700">
                                            {addressParts.join(', ')}
                                        </div>
                                    )}
                                </div>

                                {/* Compact Items Table */}
                                <div className="border-b border-slate-300 py-1.5">
                                    <table className="w-full text-left text-[9px]">
                                        <thead>
                                            <tr className="border-b border-slate-200 font-bold uppercase text-slate-600">
                                                <th className="pb-1">Item</th>
                                                <th className="w-8 pb-1 text-center">Qty</th>
                                                <th className="w-14 pb-1 text-right">Total</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {order.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="py-1 pr-1">
                                                        <div className="font-semibold text-slate-900">
                                                            {item.product_name}
                                                        </div>
                                                        {item.variant_name && (
                                                            <div className="text-[8px] text-slate-500">
                                                                {item.variant_name}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="py-1 text-center font-mono font-semibold">
                                                        {item.quantity}
                                                    </td>
                                                    <td className="py-1 text-right font-mono font-semibold">
                                                        {formatPrice(item.line_total)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Totals */}
                                <div className="space-y-0.5 pt-1.5 text-[9px]">
                                    <div className="flex justify-between text-slate-600">
                                        <span>Subtotal</span>
                                        <span className="font-mono">{formatPrice(order.subtotal)}</span>
                                    </div>
                                    {Number(order.shipping_charge) > 0 && (
                                        <div className="flex justify-between text-slate-600">
                                            <span>Delivery</span>
                                            <span className="font-mono">{formatPrice(order.shipping_charge)}</span>
                                        </div>
                                    )}
                                    {Number(order.discount_amount) > 0 && (
                                        <div className="flex justify-between text-slate-600">
                                            <span>Discount</span>
                                            <span className="font-mono">-{formatPrice(order.discount_amount)}</span>
                                        </div>
                                    )}
                                    <div className="mt-1 flex items-center justify-between border-t border-slate-900 pt-1 text-[11px] font-extrabold">
                                        <span>{isPaid ? 'Total (PAID)' : 'Payable (COD)'}</span>
                                        <span className="font-mono">
                                            {isPaid ? formatPrice(0) : formatPrice(order.grand_total)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Bottom Company QR Scanner & Payment Strip */}
                            <div className="mt-2 flex items-center justify-between border-t border-dashed border-slate-300 pt-1.5">
                                <div className="space-y-0.5 text-[8px] text-slate-600">
                                    <div className="font-bold uppercase text-slate-800">{app.name}</div>
                                    <div className="uppercase">
                                        {order.payment_method} · {order.payment_status}
                                    </div>
                                    <div>Scan to verify order</div>
                                </div>
                                <QrCodeSvg value={qrValue} size={42} className="shrink-0 border border-slate-200" />
                            </div>
                        </div>
                    );
                })}
            </div>
        </AdminLayout>
    );
}
