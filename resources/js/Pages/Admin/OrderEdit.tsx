import React, { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    FileText,
    Hash,
    Mail,
    MapPin,
    MessageSquare,
    Minus,
    Pencil,
    Phone,
    Plus,
    Printer,
    RefreshCw,
    Search,
    ShoppingCart,
    Tag,
    Trash2,
    TrendingUp,
    Truck,
    User,
    X,
    XCircle,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Textarea } from '@/components/ui/textarea';
import { OrderInvoiceModal } from '@/components/admin/OrderInvoiceModal';
import bdLocations from '@/data/bdLocations.json';
import { formatPrice } from '@/lib/utils';

interface CourierBreakdown {
    total: number;
    delivered: number;
    cancelled: number;
    success_rate: number;
}

interface FraudSummary {
    phone: string;
    overall_success_rate: number | null;
    risk_level: string;
    total_parcels: number;
    total_delivered: number;
    total_cancelled: number;
    couriers: Record<string, CourierBreakdown>;
    source: string;
}

interface OrderItemRow {
    id?: number;
    product_id: number | null;
    product_variant_id: number | null;
    product_name: string;
    sku: string | null;
    variant_name: string | null;
    unit_price: number;
    quantity: number;
    line_total?: number;
}

interface OrderAddressRow {
    id?: number;
    type: string;
    recipient_name: string;
    phone: string;
    address_line_1: string;
    area: string | null;
    city: string;
    district: string | null;
}

interface ShipmentInfo {
    id: number;
    courier_name: string;
    tracking_number: string | null;
    status: string;
    shipped_at: string | null;
}

interface StatusHistoryRow {
    id: number;
    from_status: string | null;
    to_status: string;
    note: string | null;
    created_at: string;
    actor?: { id: number; name: string } | null;
}

interface FullOrder {
    id: number;
    order_number: string;
    customer_name: string;
    customer_email: string | null;
    customer_phone: string;
    status: string;
    payment_status: string;
    payment_method: string;
    subtotal: number;
    discount_amount: number;
    shipping_charge: number;
    tax_amount: number;
    grand_total: number;
    notes: string | null;
    follow_up_at: string | null;
    created_at: string;
    items: OrderItemRow[];
    addresses: OrderAddressRow[];
    shipment?: ShipmentInfo | null;
    status_histories?: StatusHistoryRow[];
}

interface CustomerOrderRow {
    id: number;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    status: string;
    payment_status: string;
    payment_method: string;
    grand_total: number;
    follow_up_at: string | null;
    created_at: string;
    shipment?: ShipmentInfo | null;
}

interface OrderEditProps {
    order: FullOrder;
    customerOrders: CustomerOrderRow[];
    fraudSummary: FraudSummary;
    couriers: string[];
    validTransitions: Record<string, string[]>;
}

const statusTone: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
    pending: 'warning',
    confirmed: 'default',
    on_hold: 'warning',
    processing: 'default',
    packed: 'default',
    shipped: 'default',
    out_for_delivery: 'default',
    delivered: 'success',
    cancelled: 'danger',
    returned: 'danger',
    refunded: 'danger',
};

export default function OrderEdit({
    order,
    customerOrders = [],
    fraudSummary: initialFraudSummary,
    couriers = [],
    validTransitions = {},
}: OrderEditProps) {
    const shipAddr = order.addresses?.find((a) => a.type === 'shipping') ?? order.addresses?.[0];
    // Checkout.tsx stores: area = Division, city = District (Jela), district = Thana / Upazila
    const rawDivision = (shipAddr?.area ?? '').trim();
    const rawCity = (shipAddr?.city ?? '').trim();
    const rawThana = (shipAddr?.district ?? '').trim();

    const findDivByName = (name: string) =>
        bdLocations.divisions.find(
            (div) =>
                div.name.toLowerCase() === name.toLowerCase() ||
                div.name.toLowerCase() === name.toLowerCase().replace(/\s*division$/i, '').trim()
        );

    const findDivByDistrict = (distName: string) =>
        bdLocations.divisions.find((div) =>
            div.districts.some((dist) => dist.name.toLowerCase() === distName.toLowerCase())
        );

    const matchedDivObj =
        (rawDivision ? findDivByName(rawDivision) : undefined) ??
        (rawCity ? findDivByDistrict(rawCity) : undefined);

    const resolvedDivision = matchedDivObj?.name ?? rawDivision;
    const matchedDistObj = matchedDivObj?.districts.find(
        (dist) => dist.name.toLowerCase() === rawCity.toLowerCase()
    );
    const resolvedCity = matchedDistObj?.name ?? rawCity;
    const matchedThana = matchedDistObj?.thanas.find(
        (t) =>
            t.toLowerCase() === rawThana.toLowerCase() ||
            (rawThana === '' && t.toLowerCase() === rawDivision.toLowerCase())
    );
    const resolvedArea = matchedThana ?? rawThana;

    const [customerName, setCustomerName] = useState(order.customer_name ?? '');
    const [customerPhone, setCustomerPhone] = useState(order.customer_phone ?? '');
    const [customerEmail, setCustomerEmail] = useState(order.customer_email ?? '');
    const [addressLine1, setAddressLine1] = useState(shipAddr?.address_line_1 ?? '');
    const [editDivision, setEditDivision] = useState(resolvedDivision);
    const [editCity, setEditCity] = useState(resolvedCity);
    const [editThana, setEditThana] = useState(resolvedArea);

    const [paymentMethod, setPaymentMethod] = useState(order.payment_method ?? 'cod');
    const [orderStatus, setOrderStatus] = useState(order.status ?? 'pending');
    const [followUpAt, setFollowUpAt] = useState(order.follow_up_at ?? '');
    const [shippingCharge, setShippingCharge] = useState<number>(Number(order.shipping_charge ?? 0));
    const [discountAmount, setDiscountAmount] = useState<number>(Number(order.discount_amount ?? 0));
    const [notes, setNotes] = useState(order.notes ?? '');

    const [items, setItems] = useState<OrderItemRow[]>(
        (order.items ?? []).map((it) => ({
            product_id: it.product_id,
            product_variant_id: it.product_variant_id,
            product_name: it.product_name,
            sku: it.sku,
            variant_name: it.variant_name,
            unit_price: Number(it.unit_price),
            quantity: Number(it.quantity),
        }))
    );

    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [productSearch, setProductSearch] = useState('');
    const [productResults, setProductResults] = useState<OrderItemRow[]>([]);
    const [searchingProducts, setSearchingProducts] = useState(false);

    const [fraudDetail, setFraudDetail] = useState<FraudSummary>(initialFraudSummary);
    const [fraudRefreshing, setFraudRefreshing] = useState(false);
    const [syncingCourier, setSyncingCourier] = useState(false);
    const [copiedInvoice, setCopiedInvoice] = useState(false);
    const [invoiceOrderId, setInvoiceOrderId] = useState<number | null>(null);
    const [showAddSearch, setShowAddSearch] = useState(false);
    const [editingSummary, setEditingSummary] = useState(false);

    const courierForm = useForm({
        courier_name: order.shipment?.courier_name || couriers[0] || 'Steadfast',
        tracking_number: order.shipment?.tracking_number || '',
        mark_shipped: false,
    });

    const divisionOptions = [
        ...bdLocations.divisions.map((d) => ({ value: d.name, label: d.name })),
        ...(editDivision && !bdLocations.divisions.some((d) => d.name === editDivision)
            ? [{ value: editDivision, label: editDivision }]
            : []),
    ];
    const activeDivision = bdLocations.divisions.find((d) => d.name === editDivision);
    const baseDistricts = (activeDivision?.districts ?? []).map((dist) => ({
        value: dist.name,
        label: dist.name,
    }));
    const districtOptions =
        editCity && !baseDistricts.some((d) => d.value === editCity)
            ? [{ value: editCity, label: editCity }, ...baseDistricts]
            : baseDistricts;

    const activeDistrict = activeDivision?.districts.find((dist) => dist.name === editCity);
    const baseThanas = (activeDistrict?.thanas ?? []).map((t) => ({
        value: t,
        label: t,
    }));
    const thanaOptions =
        editThana && !baseThanas.some((t) => t.value === editThana)
            ? [{ value: editThana, label: editThana }, ...baseThanas]
            : baseThanas;

    const handleSearchProducts = async (query: string) => {
        setProductSearch(query);
        if (query.trim().length < 2) {
            setProductResults([]);
            return;
        }
        setSearchingProducts(true);
        try {
            const res = await fetch(`/admin/orders/products/search?q=${encodeURIComponent(query.trim())}`, {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const json = await res.json();
                setProductResults(json.products ?? []);
            }
        } finally {
            setSearchingProducts(false);
        }
    };

    const addProduct = (cand: OrderItemRow) => {
        setItems((prev) => {
            const idx = prev.findIndex(
                (p) => p.product_id === cand.product_id && p.product_variant_id === cand.product_variant_id
            );
            if (idx >= 0) {
                return prev.map((it, i) => (i === idx ? { ...it, quantity: it.quantity + 1 } : it));
            }
            return [
                ...prev,
                {
                    product_id: cand.product_id,
                    product_variant_id: cand.product_variant_id,
                    product_name: cand.product_name,
                    sku: cand.sku,
                    variant_name: cand.variant_name,
                    unit_price: Number(cand.unit_price),
                    quantity: 1,
                },
            ];
        });
        setProductSearch('');
        setProductResults([]);
    };

    const updateQuantity = (index: number, nextQty: number) => {
        setItems((prev) =>
            prev.map((it, i) => (i === index ? { ...it, quantity: Math.max(1, nextQty) } : it))
        );
    };

    const removeItem = (index: number) => {
        if (items.length <= 1) return;
        setItems((prev) => prev.filter((_, i) => i !== index));
    };

    const subtotal = items.reduce(
        (sum, it) => sum + Number(it.unit_price || 0) * Math.max(1, Number(it.quantity || 1)),
        0
    );
    const grandTotal = Math.max(
        0,
        subtotal - Number(discountAmount || 0) + Number(shippingCharge || 0) + Number(order.tax_amount ?? 0)
    );

    const handleSaveOrder = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (items.length === 0) return;

        setSaving(true);
        setErrorMsg(null);
        router.put(
            `/admin/orders/${order.id}`,
            {
                customer_name: customerName,
                customer_phone: customerPhone,
                customer_email: customerEmail || null,
                payment_method: paymentMethod,
                status: orderStatus,
                follow_up_at: followUpAt || null,
                shipping_charge: Number(shippingCharge || 0),
                discount_amount: Number(discountAmount || 0),
                notes: notes || null,
                shipping_address: {
                    address_line_1: addressLine1,
                    area: editDivision || null,
                    city: editCity,
                    district: editThana || null,
                },
                items: items.map((it) => ({
                    product_id: it.product_id,
                    product_variant_id: it.product_variant_id,
                    product_name: it.product_name,
                    sku: it.sku,
                    variant_name: it.variant_name,
                    unit_price: Number(it.unit_price || 0),
                    quantity: Math.max(1, Number(it.quantity || 1)),
                })),
            },
            {
                preserveScroll: true,
                onError: (errors) => {
                    const first = Object.values(errors)[0];
                    setErrorMsg(typeof first === 'string' ? first : 'Please check the order fields.');
                },
                onFinish: () => setSaving(false),
            }
        );
    };

    const refreshFraud = async () => {
        if (!fraudDetail?.phone) return;
        setFraudRefreshing(true);
        try {
            const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
            const res = await fetch('/admin/orders/fraud-check', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrf,
                },
                body: JSON.stringify({ phone: fraudDetail.phone }),
            });
            if (res.ok) {
                setFraudDetail(await res.json());
            }
        } finally {
            setFraudRefreshing(false);
        }
    };

    const submitCourier = (e: React.FormEvent) => {
        e.preventDefault();
        courierForm.post(`/admin/orders/${order.id}/courier`, {
            preserveScroll: true,
        });
    };

    const syncCourier = () => {
        setSyncingCourier(true);
        router.post(
            `/admin/orders/${order.id}/courier/sync`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setSyncingCourier(false),
            }
        );
    };

    const totalSpentByPhone = customerOrders.reduce((s, o) => s + Number(o.grand_total || 0), 0);
    const siteConfirmedCount = customerOrders.filter((o) =>
        ['confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered'].includes(o.status)
    ).length;
    const siteCancelledCount = customerOrders.filter((o) =>
        ['cancelled', 'returned', 'refunded'].includes(o.status)
    ).length;
    const sitePendingCount = customerOrders.filter((o) => ['pending', 'on_hold'].includes(o.status)).length;
    const siteFinishedCount = siteConfirmedCount + siteCancelledCount;
    const siteSuccessRate =
        siteFinishedCount > 0 ? Math.round((siteConfirmedCount / siteFinishedCount) * 100) : 0;

    const defaultCourierList = ['Steadfast', 'Pathao', 'RedX', 'Paperfly'];
    const mergedCourierNames = Array.from(
        new Set([...defaultCourierList, ...Object.keys(fraudDetail.couriers ?? {})])
    );
    const courierBreakdownRows = mergedCourierNames.map((name) => {
        const stats = fraudDetail.couriers?.[name] ?? {
            total: 0,
            delivered: 0,
            cancelled: 0,
            success_rate: 100,
        };
        return { name, ...stats };
    });

    const paidAmount = order.payment_status === 'paid' ? grandTotal : 0;
    const dueAmount = Math.max(0, grandTotal - paidAmount);

    const copyInvoiceNo = () => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(order.order_number);
            setCopiedInvoice(true);
            setTimeout(() => setCopiedInvoice(false), 1500);
        }
    };

    return (
        <AdminLayout
            title={`Order #${order.order_number}`}
            subtitle={`Customer: ${order.customer_name} (${order.customer_phone})`}
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={statusTone[order.status] ?? 'default'} className="capitalize">
                        {order.status.replace(/_/g, ' ')}
                    </Badge>
                    {order.follow_up_at && (
                        <Badge variant="warning">Hold until {order.follow_up_at}</Badge>
                    )}
                    <Button type="button" variant="outline" onClick={() => setInvoiceOrderId(order.id)}>
                        <Printer />
                        Print Invoice
                    </Button>
                    <Link href="/admin/orders">
                        <Button type="button" variant="outline">
                            <ArrowLeft />
                            Back to Orders
                        </Button>
                    </Link>
                </div>
            }
        >
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 xl:items-start">
                {/* Left 2/3: Order Financial Summary & Line Items + Status + Same-Phone Order History */}
                <div className="space-y-5 xl:col-span-2">
                    {errorMsg && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                            {errorMsg}
                        </div>
                    )}

                    {/* ORDER FINANCIAL SUMMARY + PRODUCT LINE ITEMS (Image-Matched Card) */}
                    <Card className="overflow-hidden p-5">
                        {/* Header: ORDER FINANCIAL SUMMARY */}
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <span className="h-4 w-1 rounded-full bg-amber-500" />
                                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                    Order Financial Summary
                                </h2>
                            </div>
                            <Button
                                type="button"
                                size="icon"
                                variant={editingSummary ? 'destructive' : 'outline'}
                                onClick={() => setEditingSummary((v) => !v)}
                                title={editingSummary ? 'Close financial editor' : 'Edit shipping fee & discount'}
                            >
                                {editingSummary ? <X /> : <Pencil />}
                            </Button>
                        </div>

                        {/* Horizontal Summary Row */}
                        <div className="overflow-x-auto rounded-lg border border-slate-100">
                            <table className="w-full min-w-[640px] text-left text-xs">
                                <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-3.5 py-2.5">Invoice No</th>
                                        <th className="px-3.5 py-2.5">Created At</th>
                                        <th className="px-3.5 py-2.5">Discount</th>
                                        <th className="px-3.5 py-2.5">Delivery Fee</th>
                                        <th className="px-3.5 py-2.5">Grand Total</th>
                                        <th className="px-3.5 py-2.5">Paid</th>
                                        <th className="px-3.5 py-2.5">Due</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-t border-slate-100 bg-white">
                                        <td className="px-3.5 py-3">
                                            <div className="flex items-center gap-1 font-mono font-bold text-amber-600">
                                                <span>{order.order_number}</span>
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="ghost"
                                                    onClick={copyInvoiceNo}
                                                    title="Copy Invoice No"
                                                >
                                                    {copiedInvoice ? (
                                                        <Check className="text-emerald-600" />
                                                    ) : (
                                                        <Copy className="text-slate-400" />
                                                    )}
                                                </Button>
                                            </div>
                                        </td>
                                        <td className="px-3.5 py-3 text-slate-600">
                                            {new Date(order.created_at).toLocaleString()}
                                        </td>
                                        <td className="px-3.5 py-3 font-medium text-slate-700">
                                            {formatPrice(discountAmount)}
                                        </td>
                                        <td className="px-3.5 py-3 font-medium text-slate-700">
                                            {formatPrice(shippingCharge)}
                                        </td>
                                        <td className="px-3.5 py-3 font-mono font-bold text-amber-600">
                                            {formatPrice(grandTotal)}
                                        </td>
                                        <td className="px-3.5 py-3 font-medium text-slate-700">
                                            {formatPrice(paidAmount)}
                                        </td>
                                        <td className="px-3.5 py-3 font-mono font-bold text-slate-900">
                                            {formatPrice(dueAmount)}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {editingSummary && (
                            <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <Label htmlFor="payment_method">Payment Method</Label>
                                    <SearchableSelect
                                        id="payment_method"
                                        leftIcon={CreditCard}
                                        value={paymentMethod}
                                        onChange={setPaymentMethod}
                                        placeholder="Payment method..."
                                        options={[
                                            { value: 'cod', label: 'Cash on Delivery (COD)' },
                                            { value: 'bkash', label: 'bKash' },
                                            { value: 'sslcommerz', label: 'SSLCommerz' },
                                        ]}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="shipping_charge">Delivery Fee (৳)</Label>
                                    <Input
                                        id="shipping_charge"
                                        type="number"
                                        min={0}
                                        leftIcon={Truck}
                                        placeholder="0"
                                        value={shippingCharge}
                                        onChange={(e) => setShippingCharge(Number(e.target.value || 0))}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="discount_amount">Discount (৳)</Label>
                                    <Input
                                        id="discount_amount"
                                        type="number"
                                        min={0}
                                        leftIcon={Tag}
                                        placeholder="0"
                                        value={discountAmount}
                                        onChange={(e) => setDiscountAmount(Number(e.target.value || 0))}
                                    />
                                </div>
                            </div>
                        )}

                        {/* PRODUCT LINE ITEMS */}
                        <div className="mt-6">
                            <div className="mb-3 flex items-center justify-between gap-2">
                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                    Product Line Items ({items.length})
                                </h3>
                                <Button
                                    type="button"
                                    variant={showAddSearch ? 'destructive' : 'default'}
                                    onClick={() => setShowAddSearch((v) => !v)}
                                >
                                    {showAddSearch ? <X /> : <Plus />}
                                    {showAddSearch ? 'Close' : 'Add Item'}
                                </Button>
                            </div>

                            {showAddSearch && (
                                <div className="relative mb-3">
                                    <Input
                                        leftIcon={Search}
                                        value={productSearch}
                                        onChange={(e) => handleSearchProducts(e.target.value)}
                                        placeholder="Search product by name or SKU to add..."
                                    />
                                    {(searchingProducts || productResults.length > 0) && (
                                        <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                                            {searchingProducts ? (
                                                <div className="px-3 py-2.5 text-xs text-slate-400">Searching...</div>
                                            ) : (
                                                productResults.map((cand, idx) => (
                                                    <button
                                                        key={`${cand.product_id}-${cand.product_variant_id ?? 'base'}-${idx}`}
                                                        type="button"
                                                        onClick={() => {
                                                            addProduct(cand);
                                                            setShowAddSearch(false);
                                                        }}
                                                        className="flex w-full cursor-pointer items-center justify-between border-b border-slate-100 px-3.5 py-2.5 text-left text-xs last:border-0 hover:bg-emerald-50/50"
                                                    >
                                                        <div>
                                                            <div className="font-semibold text-slate-900">
                                                                {cand.product_name}
                                                            </div>
                                                            <div className="text-[11px] text-slate-500">
                                                                {cand.variant_name ? `${cand.variant_name} · ` : ''}
                                                                {cand.sku ?? ''}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono font-bold text-slate-900">
                                                                {formatPrice(cand.unit_price)}
                                                            </span>
                                                            <span className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                                                + Add
                                                            </span>
                                                        </div>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="overflow-x-auto rounded-lg border border-slate-100">
                                <table className="w-full min-w-[640px] text-left text-xs">
                                    <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-3.5 py-2.5">Product Name</th>
                                            <th className="px-3.5 py-2.5">Variants</th>
                                            <th className="px-3.5 py-2.5">SKU</th>
                                            <th className="px-3.5 py-2.5">Price</th>
                                            <th className="w-32 px-3.5 py-2.5 text-center">Quantity</th>
                                            <th className="px-3.5 py-2.5 text-right">Total</th>
                                            <th className="w-16 px-3 py-2.5 text-center">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {items.map((item, idx) => (
                                            <tr key={`${item.product_id}-${item.product_variant_id ?? 'base'}-${idx}`}>
                                                <td className="px-3.5 py-3 font-semibold text-amber-600">
                                                    {item.product_name}
                                                </td>
                                                <td className="px-3.5 py-3">
                                                    <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                                        {item.variant_name || 'N/A'}
                                                    </span>
                                                </td>
                                                <td className="px-3.5 py-3 font-mono text-[11px] text-slate-600">
                                                    {item.sku || '—'}
                                                </td>
                                                <td className="px-3.5 py-3 font-mono font-medium text-slate-700">
                                                    {formatPrice(item.unit_price)}
                                                </td>
                                                <td className="px-3.5 py-3">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="outline"
                                                            onClick={() => updateQuantity(idx, item.quantity - 1)}
                                                            aria-label="Decrease quantity"
                                                        >
                                                            <Minus />
                                                        </Button>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            value={item.quantity}
                                                            onChange={(e) =>
                                                                updateQuantity(idx, Number(e.target.value || 1))
                                                            }
                                                            className="h-10 w-12 rounded-lg border border-input bg-card text-center font-mono text-xs focus:border-primary focus:outline-none"
                                                        />
                                                        <Button
                                                            type="button"
                                                            size="icon"
                                                            variant="outline"
                                                            onClick={() => updateQuantity(idx, item.quantity + 1)}
                                                            aria-label="Increase quantity"
                                                        >
                                                            <Plus />
                                                        </Button>
                                                    </div>
                                                </td>
                                                <td className="px-3.5 py-3 text-right font-mono font-bold text-amber-600">
                                                    {formatPrice(item.unit_price * item.quantity)}
                                                </td>
                                                <td className="px-3 py-3 text-center">
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="destructive"
                                                        onClick={() => removeItem(idx)}
                                                        disabled={items.length <= 1}
                                                        title="Remove item"
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </Card>

                    {/* Status, Delivery Schedule & Notes Card */}
                    <Card className="p-5">
                        <div className="mb-4 flex items-center gap-2">
                            <span className="h-4 w-1 rounded-full bg-indigo-600" />
                            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                Order Status, Schedule &amp; Notes
                            </h2>
                        </div>

                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="order_status">Order Status</Label>
                                    <SearchableSelect
                                        id="order_status"
                                        leftIcon={CheckCircle2}
                                        value={orderStatus}
                                        onChange={setOrderStatus}
                                        placeholder="Order status..."
                                        options={[
                                            { value: 'pending', label: 'Pending' },
                                            { value: 'confirmed', label: 'Confirmed' },
                                            { value: 'on_hold', label: 'On Hold (Deliver Later)' },
                                            { value: 'processing', label: 'Processing' },
                                            { value: 'packed', label: 'Packed' },
                                            { value: 'shipped', label: 'Shipped' },
                                            { value: 'out_for_delivery', label: 'Out for Delivery' },
                                            { value: 'delivered', label: 'Delivered' },
                                            { value: 'returned', label: 'Returned' },
                                            { value: 'cancelled', label: 'Cancelled' },
                                        ]}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="follow_up_at">
                                        Scheduled / Follow-up Date (e.g. 4-5 days later)
                                    </Label>
                                    <Input
                                        id="follow_up_at"
                                        type="date"
                                        leftIcon={Calendar}
                                        value={followUpAt}
                                        onChange={(e) => setFollowUpAt(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="order_notes">Order Notes</Label>
                                <Textarea
                                    id="order_notes"
                                    leftIcon={MessageSquare}
                                    rows={2}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Customer call note, delivery instruction..."
                                />
                            </div>

                            <div className="flex justify-end pt-1">
                                <Button
                                    type="button"
                                    onClick={() => handleSaveOrder()}
                                    loading={saving}
                                >
                                    <CheckCircle2 />
                                    {saving ? 'Saving...' : 'Save Order Changes'}
                                </Button>
                            </div>
                        </div>
                    </Card>

                    {/* CUSTOMER RELIABILITY & COURIER INTELLIGENCE (Screenshot-Matched Card) */}
                    <Card id="courier-risk" className="p-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <span className="h-4 w-1 rounded-full bg-amber-500" />
                                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                    Customer Reliability &amp; Courier Intelligence: {order.customer_name}
                                </h2>
                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-600">
                                    {fraudDetail.risk_level === 'new'
                                        ? 'Verified Lead'
                                        : fraudDetail.risk_level.replace(/_/g, ' ')}
                                </span>
                            </div>
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={refreshFraud}
                                loading={fraudRefreshing}
                            >
                                <RefreshCw />
                                Refresh
                            </Button>
                        </div>

                        {/* Site E-Commerce Orders Strip */}
                        <div className="flex flex-wrap items-center gap-5 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs font-semibold text-slate-700">
                            <span>
                                E-Commerce: <strong className="text-amber-600">{customerOrders.length}</strong>
                            </span>
                            <span>
                                Confirmed: <strong className="text-emerald-600">{siteConfirmedCount}</strong>
                            </span>
                            <span>
                                Cancelled: <strong className="text-rose-600">{siteCancelledCount}</strong>
                            </span>
                            <span>
                                Pending: <strong className="text-amber-500">{sitePendingCount}</strong>
                            </span>
                        </div>

                        {/* Site Delivery Success Rate Progress Bar */}
                        <div className="mt-4">
                            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-slate-800">
                                <span>Site Delivery Success Rate:</span>
                                <span className="font-mono text-slate-600">{siteSuccessRate}%</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                                <div
                                    className="h-full rounded-full bg-emerald-500 transition-all"
                                    style={{ width: `${siteSuccessRate}%` }}
                                />
                            </div>
                        </div>

                        {/* COURIER FRAUD INTELLIGENCE SUMMARY (4 Stat Cards) */}
                        <div className="mt-5">
                            <div className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
                                Courier Fraud Intelligence Summary:
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                                        <ShoppingCart className="h-4 w-4" />
                                    </span>
                                    <div>
                                        <div className="text-[11px] font-semibold text-sky-600">মোট অর্ডার</div>
                                        <div className="font-mono text-lg font-extrabold text-slate-900">
                                            {fraudDetail.total_parcels}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                                        <CheckCircle2 className="h-4 w-4" />
                                    </span>
                                    <div>
                                        <div className="text-[11px] font-semibold text-emerald-600">মোট ডেলিভারি</div>
                                        <div className="font-mono text-lg font-extrabold text-slate-900">
                                            {fraudDetail.total_delivered}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                                        <XCircle className="h-4 w-4" />
                                    </span>
                                    <div>
                                        <div className="text-[11px] font-semibold text-rose-600">মোট বাতিল</div>
                                        <div className="font-mono text-lg font-extrabold text-slate-900">
                                            {fraudDetail.total_cancelled}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3 shadow-2xs">
                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                                        <TrendingUp className="h-4 w-4" />
                                    </span>
                                    <div>
                                        <div className="text-[11px] font-semibold text-amber-600">ডেলিভারি রেট</div>
                                        <div className="font-mono text-lg font-extrabold text-slate-900">
                                            {fraudDetail.overall_success_rate ?? 0}%
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* COURIER INTELLIGENCE & DELIVERY BREAKDOWN TABLE */}
                        <div className="mt-5">
                            <div className="mb-2.5 flex items-center justify-between">
                                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
                                    Courier Intelligence &amp; Delivery Breakdown:
                                </span>
                                <span className="text-[11px] text-slate-400">
                                    Source: {fraudDetail.source === 'api' ? '3rd-Party API' : 'Local History'}
                                </span>
                            </div>
                            <div className="overflow-x-auto rounded-xl border border-slate-100">
                                <table className="w-full min-w-[540px] text-left text-xs">
                                    <thead className="bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider">
                                        <tr>
                                            <th className="px-4 py-2.5 text-slate-500">Courier</th>
                                            <th className="px-4 py-2.5 text-center text-sky-600">Total Orders</th>
                                            <th className="px-4 py-2.5 text-center text-emerald-600">Delivered</th>
                                            <th className="px-4 py-2.5 text-center text-rose-600">Cancelled</th>
                                            <th className="px-4 py-2.5 text-right text-amber-600">Delivery %</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 bg-white">
                                        {courierBreakdownRows.map((row) => (
                                            <tr key={row.name} className="hover:bg-slate-50/60">
                                                <td className="px-4 py-3 font-bold uppercase text-slate-800">
                                                    {row.name}
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono font-semibold text-sky-600">
                                                    {row.total}
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono font-semibold text-emerald-600">
                                                    {row.delivered}
                                                </td>
                                                <td className="px-4 py-3 text-center font-mono font-semibold text-rose-600">
                                                    {row.cancelled}
                                                </td>
                                                <td
                                                    className={`px-4 py-3 text-right font-mono font-bold ${
                                                        row.success_rate >= 80
                                                            ? 'text-emerald-600'
                                                            : row.success_rate >= 50
                                                              ? 'text-amber-600'
                                                              : 'text-rose-600'
                                                    }`}
                                                >
                                                    {row.success_rate}%
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </Card>

                    {/* All Orders by Same Phone Number with Invoice Links */}
                    <Card className="overflow-hidden p-0">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="text-sm font-bold text-slate-900">
                                    All Orders for {order.customer_phone} ({customerOrders.length})
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Total lifetime order value: {formatPrice(totalSpentByPhone)}
                                </p>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-2.5">Order #</th>
                                        <th className="px-4 py-2.5">Status</th>
                                        <th className="px-4 py-2.5">Courier</th>
                                        <th className="px-4 py-2.5 text-right">Total</th>
                                        <th className="px-4 py-2.5 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {customerOrders.map((co) => (
                                        <tr
                                            key={co.id}
                                            className={co.id === order.id ? 'bg-indigo-50/50' : 'hover:bg-slate-50'}
                                        >
                                            <td className="px-4 py-2.5">
                                                <div className="font-mono font-bold text-slate-900">
                                                    {co.order_number}
                                                    {co.id === order.id && (
                                                        <span className="ml-1.5 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                                                            Current
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-[11px] text-slate-400">
                                                    {new Date(co.created_at).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                <Badge variant={statusTone[co.status] ?? 'default'} className="capitalize">
                                                    {co.status.replace(/_/g, ' ')}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-2.5">
                                                {co.shipment ? (
                                                    <div>
                                                        <div className="font-semibold text-slate-800">
                                                            {co.shipment.courier_name}
                                                        </div>
                                                        {co.shipment.tracking_number && (
                                                            <div className="font-mono text-[10px] text-slate-500">
                                                                {co.shipment.tracking_number}
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-slate-400">Unassigned</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-900">
                                                {formatPrice(co.grand_total)}
                                            </td>
                                            <td className="px-4 py-2.5 text-center">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="icon"
                                                        onClick={() => setInvoiceOrderId(co.id)}
                                                        title="Print Invoice"
                                                        aria-label="Print Invoice"
                                                    >
                                                        <FileText />
                                                    </Button>
                                                    {co.id !== order.id && (
                                                        <Link href={`/admin/orders/${co.order_number}/details`}>
                                                            <Button variant="secondary" size="icon" title="Order Details" aria-label="Order Details">
                                                                <Pencil />
                                                            </Button>
                                                        </Link>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                </div>

                {/* Right 1/3: Customer Info & Shipping Address ABOVE All Couriers Overview */}
                <div className="space-y-5 xl:sticky xl:top-20 xl:self-start">
                    {/* Customer Information (Top Right) */}
                    <Card className="p-5">
                        <div className="mb-3.5 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                            <span className="h-4 w-1 rounded-full bg-indigo-600" />
                            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                Customer Information
                            </h2>
                        </div>
                        <div className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="customer_name" required>
                                    Customer Name
                                </Label>
                                <Input
                                    id="customer_name"
                                    leftIcon={User}
                                    placeholder="Full name"
                                    value={customerName}
                                    onChange={(e) => setCustomerName(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="customer_phone" required>
                                    Phone Number
                                </Label>
                                <Input
                                    id="customer_phone"
                                    leftIcon={Phone}
                                    placeholder="01XXXXXXXXX"
                                    value={customerPhone}
                                    onChange={(e) => setCustomerPhone(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="customer_email">Email (Optional)</Label>
                                <Input
                                    id="customer_email"
                                    type="email"
                                    leftIcon={Mail}
                                    placeholder="customer@example.com"
                                    value={customerEmail}
                                    onChange={(e) => setCustomerEmail(e.target.value)}
                                />
                            </div>
                        </div>
                    </Card>

                    {/* Shipping Address (Right, above All Couriers Overview) */}
                    <Card className="p-5">
                        <div className="mb-3.5 flex items-center gap-2 border-b border-slate-100 pb-2.5">
                            <span className="h-4 w-1 rounded-full bg-emerald-600" />
                            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                                Shipping Address
                            </h2>
                        </div>
                        <div className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="address_line_1" required>
                                    Street / House / Road
                                </Label>
                                <Input
                                    id="address_line_1"
                                    leftIcon={MapPin}
                                    placeholder="House, road, block..."
                                    value={addressLine1}
                                    onChange={(e) => setAddressLine1(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit_division">Division</Label>
                                <SearchableSelect
                                    id="edit_division"
                                    leftIcon={MapPin}
                                    value={editDivision}
                                    onChange={(val) => {
                                        setEditDivision(val);
                                        setEditCity('');
                                        setEditThana('');
                                    }}
                                    placeholder="Select division..."
                                    options={divisionOptions}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit_city" required>
                                    District (Jela)
                                </Label>
                                <SearchableSelect
                                    id="edit_city"
                                    leftIcon={MapPin}
                                    value={editCity}
                                    onChange={(val) => {
                                        setEditCity(val);
                                        setEditThana('');
                                    }}
                                    placeholder="Select district..."
                                    disabled={!editDivision}
                                    options={districtOptions}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit_thana">Thana / Upazila</Label>
                                <SearchableSelect
                                    id="edit_thana"
                                    leftIcon={MapPin}
                                    value={editThana}
                                    onChange={setEditThana}
                                    placeholder="Select thana..."
                                    disabled={!editCity}
                                    allowClear
                                    options={thanaOptions}
                                />
                            </div>
                        </div>
                    </Card>

                    {/* Courier Assignment & Live Sync */}
                    <Card className="p-5">
                        <div className="flex items-center justify-between">
                            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                <Truck className="h-4 w-4 text-primary" />
                                Courier &amp; Tracking
                            </h2>
                            {order.shipment && (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={syncCourier}
                                    loading={syncingCourier}
                                >
                                    <RefreshCw />
                                    Sync Status
                                </Button>
                            )}
                        </div>

                        {order.shipment?.status && (
                            <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                                Current Courier Status:{' '}
                                <span className="font-semibold capitalize text-slate-900">
                                    {order.shipment.status.replace(/_/g, ' ')}
                                </span>
                            </div>
                        )}

                        <form onSubmit={submitCourier} className="mt-4 space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="courier_name" required>
                                    Courier Service
                                </Label>
                                <SearchableSelect
                                    id="courier_name"
                                    leftIcon={Truck}
                                    value={courierForm.data.courier_name}
                                    onChange={(val) => courierForm.setData('courier_name', val)}
                                    placeholder="Select courier..."
                                    options={couriers.map((c) => ({ value: c, label: c }))}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="tracking_number">Tracking / Consignment ID</Label>
                                <Input
                                    id="tracking_number"
                                    leftIcon={Hash}
                                    value={courierForm.data.tracking_number}
                                    onChange={(e) => courierForm.setData('tracking_number', e.target.value)}
                                    placeholder="Auto-generated if blank"
                                />
                            </div>
                            {(validTransitions[order.status] ?? []).includes('shipped') && (
                                <Checkbox
                                    checked={courierForm.data.mark_shipped}
                                    onCheckedChange={(c) => courierForm.setData('mark_shipped', Boolean(c))}
                                    label="Mark order as Shipped immediately"
                                />
                            )}
                            <Button type="submit" loading={courierForm.processing} className="w-full">
                                <Truck />
                                {order.shipment ? 'Update Courier' : 'Assign & Dispatch Courier'}
                            </Button>
                        </form>
                    </Card>

                    {/* Order Status History */}
                    {order.status_histories && order.status_histories.length > 0 && (
                        <Card className="p-5">
                            <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                <Clock className="h-4 w-4 text-primary" />
                                Status Timeline
                            </h2>
                            <div className="space-y-2.5 text-xs">
                                {order.status_histories.map((h) => (
                                    <div key={h.id} className="border-l-2 border-indigo-200 pl-3">
                                        <div className="font-semibold capitalize text-slate-900">
                                            {h.to_status.replace(/_/g, ' ')}
                                        </div>
                                        {h.note && <div className="text-[11px] text-slate-600">{h.note}</div>}
                                        <div className="text-[10px] text-slate-400">
                                            {h.actor?.name ? `${h.actor.name} · ` : ''}
                                            {new Date(h.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    )}
                </div>
            </div>

            <OrderInvoiceModal
                orderId={invoiceOrderId}
                initialOrder={invoiceOrderId === order.id ? (order as never) : null}
                onClose={() => setInvoiceOrderId(null)}
            />
        </AdminLayout>
    );
}
