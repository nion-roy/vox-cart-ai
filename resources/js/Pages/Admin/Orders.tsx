import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Calendar,
    CheckCircle2,
    CreditCard,
    FileText,
    Filter,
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
    RotateCcw,
    Search,
    ShieldCheck,
    ShoppingCart,
    Tag,
    Trash2,
    Truck,
    User,
    Wallet,
    X,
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
import { Pagination, type LaravelPaginator } from '@/components/shared/Pagination';
import { TableSearch } from '@/components/shared/TableSearch';
import { OrderInvoiceModal } from '@/components/admin/OrderInvoiceModal';
import bdLocations from '@/data/bdLocations.json';
import { formatPrice } from '@/lib/utils';

interface ShipmentInfo {
    id: number;
    courier_name: string;
    tracking_number: string | null;
    status: string;
    shipped_at: string | null;
}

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

interface AdminOrderRow {
    id: number;
    order_number: string;
    customer_name: string;
    customer_email?: string | null;
    customer_phone: string;
    status: string;
    payment_status: string;
    payment_method: string;
    subtotal?: number;
    discount_amount?: number;
    shipping_charge?: number;
    tax_amount?: number;
    grand_total: number;
    notes?: string | null;
    follow_up_at?: string | null;
    created_at: string;
    shipment?: ShipmentInfo | null;
    items?: OrderItemRow[];
    addresses?: OrderAddressRow[];
}

interface OrdersProps {
    orders: LaravelPaginator<AdminOrderRow>;
    fraudSummaries?: Record<string, FraudSummary>;
    statusCounts: Record<string, number>;
    couriers: string[];
    validTransitions: Record<string, string[]>;
    filters?: {
        search?: string;
        status?: string;
        payment_method?: string;
        payment_status?: string;
        courier?: string;
        per_page?: number;
    };
}

const statusTabs = [
    { key: '', label: 'All Orders', countKey: 'all' },
    { key: 'incomplete', label: 'Incomplete', countKey: 'incomplete' },
    { key: 'pending', label: 'Pending', countKey: 'pending' },
    { key: 'confirmed', label: 'Confirmed', countKey: 'confirmed' },
    { key: 'on_hold', label: 'On Hold (Later)', countKey: 'on_hold' },
    { key: 'processing', label: 'Processing', countKey: 'processing' },
    { key: 'packed', label: 'Packed', countKey: 'packed' },
    { key: 'shipped', label: 'Shipped', countKey: 'shipped' },
    { key: 'out_for_delivery', label: 'Out for Delivery', countKey: 'out_for_delivery' },
    { key: 'delivered', label: 'Delivered', countKey: 'delivered' },
    { key: 'returned', label: 'Returned', countKey: 'returned' },
    { key: 'cancelled', label: 'Cancelled', countKey: 'cancelled' },
];

export default function Orders({
    orders,
    fraudSummaries = {},
    statusCounts = {},
    couriers = [],
    validTransitions = {},
    filters = {},
}: OrdersProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [paymentMethod, setPaymentMethod] = useState(filters.payment_method ?? '');
    const [paymentStatus, setPaymentStatus] = useState(filters.payment_status ?? '');
    const [courier, setCourier] = useState(filters.courier ?? '');

    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkAction, setBulkAction] = useState<'status' | 'payment_status' | 'courier'>('status');
    const [bulkValue, setBulkValue] = useState<string>('confirmed');
    const [bulkMarkShipped, setBulkMarkShipped] = useState<boolean>(false);
    const [bulkProcessing, setBulkProcessing] = useState<boolean>(false);

    const [courierModalOpen, setCourierModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(null);
    const [syncingOrderId, setSyncingOrderId] = useState<number | null>(null);
    const [invoiceOrder, setInvoiceOrder] = useState<AdminOrderRow | null>(null);

    const [fraudModalOpen, setFraudModalOpen] = useState(false);
    const [fraudCustomerName, setFraudCustomerName] = useState('');
    const [fraudDetail, setFraudDetail] = useState<FraudSummary | null>(null);
    const [fraudRefreshing, setFraudRefreshing] = useState(false);
    const [fraudOverrides, setFraudOverrides] = useState<Record<string, FraudSummary>>({});

    // Edit Order Modal state
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingOrder, setEditingOrder] = useState<AdminOrderRow | null>(null);
    const [editSaving, setEditSaving] = useState(false);
    const [editError, setEditError] = useState<string | null>(null);
    const [editCustomerName, setEditCustomerName] = useState('');
    const [editCustomerPhone, setEditCustomerPhone] = useState('');
    const [editCustomerEmail, setEditCustomerEmail] = useState('');
    const [editAddressLine1, setEditAddressLine1] = useState('');
    const [editArea, setEditArea] = useState('');
    const [editCity, setEditCity] = useState('');
    const [editDistrict, setEditDistrict] = useState('');
    const [editPaymentMethod, setEditPaymentMethod] = useState('cod');
    const [editShippingCharge, setEditShippingCharge] = useState<number>(0);
    const [editDiscountAmount, setEditDiscountAmount] = useState<number>(0);
    const [editStatus, setEditStatus] = useState('pending');
    const [editFollowUpAt, setEditFollowUpAt] = useState('');
    const [editNotes, setEditNotes] = useState('');
    const [editItems, setEditItems] = useState<OrderItemRow[]>([]);
    const [productSearch, setProductSearch] = useState('');
    const [productResults, setProductResults] = useState<OrderItemRow[]>([]);
    const [searchingProducts, setSearchingProducts] = useState(false);

    const courierForm = useForm({
        courier_name: couriers[0] ?? 'Steadfast',
        tracking_number: '',
        mark_shipped: false,
    });

    const applyFilters = (overrides: Record<string, string | number | undefined> = {}) => {
        const nextStatus = overrides.status !== undefined ? String(overrides.status) : status;
        router.get(
            '/admin/orders',
            {
                search: (overrides.search !== undefined ? String(overrides.search) : search) || undefined,
                status: nextStatus || undefined,
                payment_method:
                    (overrides.payment_method !== undefined ? String(overrides.payment_method) : paymentMethod) ||
                    undefined,
                payment_status:
                    (overrides.payment_status !== undefined ? String(overrides.payment_status) : paymentStatus) ||
                    undefined,
                courier: (overrides.courier !== undefined ? String(overrides.courier) : courier) || undefined,
                per_page: orders?.per_page || undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilter = (e?: React.FormEvent) => {
        e?.preventDefault();
        applyFilters();
    };

    const handleTabClick = (tabKey: string) => {
        setSelectedIds([]);
        setStatus(tabKey);
        applyFilters({ status: tabKey });
    };

    const handleReset = () => {
        setSelectedIds([]);
        setSearch('');
        setStatus('');
        setPaymentMethod('');
        setPaymentStatus('');
        setCourier('');
        router.get('/admin/orders');
    };

    const allVisibleSelected = orders.data.length > 0 && orders.data.every((o) => selectedIds.includes(o.id));

    const toggleSelectAll = () => {
        if (allVisibleSelected) {
            setSelectedIds([]);
        } else {
            setSelectedIds(orders.data.map((o) => o.id));
        }
    };

    const toggleSelectOne = (orderId: number) => {
        setSelectedIds((prev) =>
            prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
        );
    };

    const getFraudSummary = (phone: string): FraudSummary | undefined =>
        fraudOverrides[phone] ?? fraudSummaries[phone];

    const openFraudModal = (order: AdminOrderRow) => {
        const existing = getFraudSummary(order.customer_phone) ?? {
            phone: order.customer_phone,
            overall_success_rate: null,
            risk_level: 'new',
            total_parcels: 0,
            total_delivered: 0,
            total_cancelled: 0,
            couriers: {},
            source: 'local_history',
        };
        setFraudCustomerName(order.customer_name);
        setFraudDetail(existing);
        setFraudModalOpen(true);
    };

    const refreshFraudCheck = async () => {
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
                const updated: FraudSummary = await res.json();
                setFraudDetail(updated);
                setFraudOverrides((prev) => ({ ...prev, [fraudDetail.phone]: updated }));
            }
        } finally {
            setFraudRefreshing(false);
        }
    };

    const syncCourierStatus = (orderId: number) => {
        setSyncingOrderId(orderId);
        router.post(
            `/admin/orders/${orderId}/courier/sync`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setSyncingOrderId(null),
            }
        );
    };

    const openEditModal = (order: AdminOrderRow) => {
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

        setEditingOrder(order);
        setEditError(null);
        setEditCustomerName(order.customer_name ?? '');
        setEditCustomerPhone(order.customer_phone ?? '');
        setEditCustomerEmail(order.customer_email ?? '');
        setEditAddressLine1(shipAddr?.address_line_1 ?? '');
        setEditArea(resolvedArea);
        setEditCity(resolvedCity);
        setEditDistrict(resolvedDivision);
        setEditPaymentMethod(order.payment_method ?? 'cod');
        setEditShippingCharge(Number(order.shipping_charge ?? 0));
        setEditDiscountAmount(Number(order.discount_amount ?? 0));
        setEditStatus(order.status ?? 'pending');
        setEditFollowUpAt(order.follow_up_at ?? '');
        setEditNotes(order.notes ?? '');
        setEditItems(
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
        setProductSearch('');
        setProductResults([]);
        setEditModalOpen(true);
    };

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

    const addProductToEditOrder = (candidate: OrderItemRow) => {
        setEditItems((prev) => {
            const existingIdx = prev.findIndex(
                (p) =>
                    p.product_id === candidate.product_id &&
                    p.product_variant_id === candidate.product_variant_id
            );
            if (existingIdx >= 0) {
                return prev.map((item, idx) =>
                    idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
                );
            }
            return [
                ...prev,
                {
                    product_id: candidate.product_id,
                    product_variant_id: candidate.product_variant_id,
                    product_name: candidate.product_name,
                    sku: candidate.sku,
                    variant_name: candidate.variant_name,
                    unit_price: Number(candidate.unit_price),
                    quantity: 1,
                },
            ];
        });
        setProductSearch('');
        setProductResults([]);
    };

    const updateEditItem = (index: number, patch: Partial<OrderItemRow>) => {
        setEditItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
    };

    const removeEditItem = (index: number) => {
        if (editItems.length <= 1) return;
        setEditItems((prev) => prev.filter((_, i) => i !== index));
    };

    const editSubtotal = editItems.reduce(
        (sum, item) => sum + Number(item.unit_price || 0) * Math.max(1, Number(item.quantity || 1)),
        0
    );
    const editGrandTotal = Math.max(
        0,
        editSubtotal - Number(editDiscountAmount || 0) + Number(editShippingCharge || 0) + Number(editingOrder?.tax_amount ?? 0)
    );

    const divisionOptions = [
        ...bdLocations.divisions.map((d) => ({ value: d.name, label: d.name })),
        ...(editDistrict && !bdLocations.divisions.some((d) => d.name === editDistrict)
            ? [{ value: editDistrict, label: editDistrict }]
            : []),
    ];
    const activeDivision = bdLocations.divisions.find((d) => d.name === editDistrict);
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
        editArea && !baseThanas.some((t) => t.value === editArea)
            ? [{ value: editArea, label: editArea }, ...baseThanas]
            : baseThanas;

    const submitEditOrder = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingOrder || editItems.length === 0) return;

        setEditSaving(true);
        setEditError(null);
        router.put(
            `/admin/orders/${editingOrder.id}`,
            {
                customer_name: editCustomerName,
                customer_phone: editCustomerPhone,
                customer_email: editCustomerEmail || null,
                payment_method: editPaymentMethod,
                status: editStatus,
                follow_up_at: editFollowUpAt || null,
                shipping_charge: Number(editShippingCharge || 0),
                discount_amount: Number(editDiscountAmount || 0),
                notes: editNotes || null,
                shipping_address: {
                    address_line_1: editAddressLine1,
                    area: editDistrict || null,
                    city: editCity,
                    district: editArea || null,
                },
                items: editItems.map((it) => ({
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
                onSuccess: () => {
                    setEditModalOpen(false);
                    setEditingOrder(null);
                },
                onError: (errors) => {
                    const firstErr = Object.values(errors)[0];
                    setEditError(typeof firstErr === 'string' ? firstErr : 'Please check the order fields.');
                },
                onFinish: () => setEditSaving(false),
            }
        );
    };

    const handleBulkActionChange = (nextAction: 'status' | 'payment_status' | 'courier') => {
        setBulkAction(nextAction);
        if (nextAction === 'status') setBulkValue('confirmed');
        if (nextAction === 'payment_status') setBulkValue('paid');
        if (nextAction === 'courier') setBulkValue(couriers[0] ?? 'Steadfast');
    };

    const submitBulkUpdate = () => {
        if (selectedIds.length === 0 || !bulkValue) return;
        setBulkProcessing(true);
        router.post(
            '/admin/orders/bulk-update',
            {
                order_ids: selectedIds,
                action: bulkAction,
                status: bulkAction === 'status' ? bulkValue : undefined,
                payment_status: bulkAction === 'payment_status' ? bulkValue : undefined,
                courier_name: bulkAction === 'courier' ? bulkValue : undefined,
                mark_shipped: bulkAction === 'courier' ? bulkMarkShipped : false,
            },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedIds([]),
                onFinish: () => setBulkProcessing(false),
            }
        );
    };

    const openCourierModal = (order: AdminOrderRow, autoShip = false) => {
        setSelectedOrder(order);
        courierForm.clearErrors();
        courierForm.setData({
            courier_name: order.shipment?.courier_name ?? couriers[0] ?? 'Steadfast',
            tracking_number: order.shipment?.tracking_number ?? `TRK-${order.order_number}`,
            mark_shipped: autoShip,
        });
        setCourierModalOpen(true);
    };

    const updateStatus = (order: AdminOrderRow, nextStatus: string) => {
        if (nextStatus === 'shipped' && !order.shipment) {
            openCourierModal(order, true);
            return;
        }
        router.patch(`/admin/orders/${order.id}/status`, { status: nextStatus }, { preserveScroll: true });
    };

    const updatePaymentStatus = (orderId: number, nextPaymentStatus: string) => {
        router.patch(
            `/admin/orders/${orderId}/payment-status`,
            { payment_status: nextPaymentStatus },
            { preserveScroll: true }
        );
    };

    const submitCourier = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedOrder) return;
        courierForm.post(`/admin/orders/${selectedOrder.id}/courier`, {
            preserveScroll: true,
            onSuccess: () => setCourierModalOpen(false),
        });
    };

    const currentPage = orders.current_page ?? 1;
    const perPage = orders.per_page ?? 10;

    return (
        <AdminLayout
            title="Order Management Hub"
            subtitle="Handle incomplete orders, payment methods, courier assignments, and order statuses in one place"
        >
            <div className="space-y-4">
                {/* Unified Status Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {statusTabs.map((tab) => {
                        const isActive = status === tab.key;
                        const count = statusCounts[tab.countKey] ?? 0;
                        return (
                            <button
                                key={tab.countKey}
                                type="button"
                                onClick={() => handleTabClick(tab.key)}
                                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    isActive
                                        ? 'border-primary bg-primary text-primary-foreground shadow-xs'
                                        : tab.key === 'incomplete' && count > 0
                                          ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                          : 'border-border bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                                    }`}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                <Card className="overflow-hidden p-0">
                    {/* Header Filtering Toolbar */}
                    <div className="border-b border-slate-100 bg-white p-4">
                        <form
                            onSubmit={handleFilter}
                            className="flex w-full flex-col items-stretch gap-3 xl:flex-row xl:items-center"
                        >
                            <TableSearch
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search order #, customer, phone or tracking #..."
                                perPage={perPage}
                            />

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 xl:flex xl:items-center">
                                <div className="w-full xl:w-40">
                                    <SearchableSelect
                                        leftIcon={CreditCard}
                                        value={paymentMethod}
                                        onChange={setPaymentMethod}
                                        placeholder="Payment Method"
                                        allowClear
                                        options={[
                                            { value: 'cod', label: 'COD' },
                                            { value: 'bkash', label: 'bKash' },
                                            { value: 'sslcommerz', label: 'SSLCommerz' },
                                        ]}
                                    />
                                </div>
                                <div className="w-full xl:w-40">
                                    <SearchableSelect
                                        leftIcon={Wallet}
                                        value={paymentStatus}
                                        onChange={setPaymentStatus}
                                        placeholder="Payment Status"
                                        allowClear
                                        options={[
                                            { value: 'unpaid', label: 'Unpaid' },
                                            { value: 'paid', label: 'Paid' },
                                            { value: 'failed', label: 'Failed' },
                                            { value: 'refunded', label: 'Refunded' },
                                        ]}
                                    />
                                </div>
                                <div className="w-full xl:w-44">
                                    <SearchableSelect
                                        leftIcon={Truck}
                                        value={courier}
                                        onChange={setCourier}
                                        placeholder="All Couriers"
                                        allowClear
                                        options={[
                                            { value: 'unassigned', label: 'Unassigned Only' },
                                            ...couriers.map((c) => ({ value: c, label: c })),
                                        ]}
                                    />
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center space-x-2">
                                <Button type="submit" className="flex-1 sm:flex-initial">
                                    <Filter className="h-4 w-4" />
                                    Filter
                                </Button>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={handleReset}
                                    className="flex-1 sm:flex-initial"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    Reset
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* Bulk Action Bar */}
                    {selectedIds.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-100 bg-indigo-50/70 px-4 py-2.5">
                            <span className="text-xs font-semibold text-indigo-900">
                                {selectedIds.length} order(s) selected
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="w-48">
                                    <SearchableSelect
                                        leftIcon={Filter}
                                        value={bulkAction}
                                        onChange={(val) =>
                                            handleBulkActionChange(val as 'status' | 'payment_status' | 'courier')
                                        }
                                        placeholder="Bulk Action..."
                                        options={[
                                            { value: 'status', label: 'Change Order Status' },
                                            { value: 'payment_status', label: 'Change Payment Status' },
                                            { value: 'courier', label: 'Assign Courier' },
                                        ]}
                                    />
                                </div>

                                {bulkAction === 'status' && (
                                    <div className="w-44">
                                        <SearchableSelect
                                            leftIcon={CheckCircle2}
                                            value={bulkValue}
                                            onChange={setBulkValue}
                                            placeholder="Select Status..."
                                            options={[
                                                { value: 'confirmed', label: 'Confirmed' },
                                                { value: 'on_hold', label: 'On Hold (Later)' },
                                                { value: 'processing', label: 'Processing' },
                                                { value: 'packed', label: 'Packed' },
                                                { value: 'shipped', label: 'Shipped' },
                                                { value: 'out_for_delivery', label: 'Out for Delivery' },
                                                { value: 'delivered', label: 'Delivered' },
                                                { value: 'cancelled', label: 'Cancelled' },
                                            ]}
                                        />
                                    </div>
                                )}

                                {bulkAction === 'payment_status' && (
                                    <div className="w-40">
                                        <SearchableSelect
                                            leftIcon={Wallet}
                                            value={bulkValue}
                                            onChange={setBulkValue}
                                            placeholder="Payment Status..."
                                            options={[
                                                { value: 'paid', label: 'Paid' },
                                                { value: 'unpaid', label: 'Unpaid' },
                                                { value: 'failed', label: 'Failed' },
                                                { value: 'refunded', label: 'Refunded' },
                                            ]}
                                        />
                                    </div>
                                )}

                                {bulkAction === 'courier' && (
                                    <>
                                        <div className="w-44">
                                            <SearchableSelect
                                                leftIcon={Truck}
                                                value={bulkValue}
                                                onChange={setBulkValue}
                                                placeholder="Select Courier..."
                                                options={couriers.map((c) => ({ value: c, label: c }))}
                                            />
                                        </div>
                                        <Checkbox
                                            checked={bulkMarkShipped}
                                            onCheckedChange={(c) => setBulkMarkShipped(Boolean(c))}
                                            label="Mark Shipped"
                                        />
                                    </>
                                )}

                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={submitBulkUpdate}
                                    loading={bulkProcessing}
                                >
                                    <CheckCircle2 />
                                    Apply
                                </Button>
                                <Link href={`/admin/orders/bulk-invoices?ids=${selectedIds.join(',')}`}>
                                    <Button type="button" size="sm" variant="outline">
                                        <Printer />
                                        Print Invoices ({selectedIds.length})
                                    </Button>
                                </Link>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setSelectedIds([])}
                                >
                                    <X />
                                    Clear
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[980px] border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    <th className="w-10 px-3 py-3 text-center">
                                        <div className="flex justify-center">
                                            <Checkbox
                                                checked={allVisibleSelected}
                                                onCheckedChange={toggleSelectAll}
                                                aria-label="Select all orders"
                                            />
                                        </div>
                                    </th>
                                    <th className="w-12 px-3 py-3 text-center">SL</th>
                                    <th className="px-4 py-3">Order #</th>
                                    <th className="px-4 py-3">Customer</th>
                                    <th className="px-4 py-3">Payment Method &amp; Status</th>
                                    <th className="px-4 py-3">Courier &amp; Tracking</th>
                                    <th className="px-4 py-3 text-right">Total</th>
                                    <th className="w-44 px-4 py-3">Order Status</th>
                                    <th className="w-44 px-4 py-3 text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {orders.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={9} className="py-12 text-center text-slate-400">
                                            <ShoppingCart size={32} className="mx-auto mb-2 text-slate-300" />
                                            No orders found matching your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    orders.data.map((o, index) => {
                                        const nextStatuses = validTransitions[o.status] ?? [];
                                        const allowedOptions = [o.status, ...nextStatuses];
                                        const isIncomplete =
                                            o.payment_method !== 'cod' &&
                                            ['pending', 'unpaid', 'failed'].includes(o.payment_status) &&
                                            !['cancelled', 'delivered', 'returned', 'refunded'].includes(o.status);

                                        return (
                                            <tr
                                                key={o.id}
                                                className={`transition-colors hover:bg-slate-50/80 ${
                                                    selectedIds.includes(o.id) ? 'bg-indigo-50/40' : ''
                                                }`}
                                            >
                                                <td className="px-3 py-3 text-center">
                                                    <div className="flex justify-center">
                                                        <Checkbox
                                                            checked={selectedIds.includes(o.id)}
                                                            onCheckedChange={() => toggleSelectOne(o.id)}
                                                            aria-label={`Select order ${o.order_number}`}
                                                        />
                                                    </div>
                                                </td>
                                                <td className="px-3 py-3 text-center font-mono text-xs font-semibold text-slate-500">
                                                    {(currentPage - 1) * perPage + index + 1}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-mono text-sm font-bold text-slate-900">
                                                        {o.order_number}
                                                    </div>
                                                    {isIncomplete && (
                                                        <span className="mt-0.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                                            Incomplete
                                                        </span>
                                                    )}
                                                    {(o.status === 'on_hold' || o.follow_up_at) && (
                                                        <span className="mt-0.5 ml-1 inline-block rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800">
                                                            {o.follow_up_at ? `Hold: ${o.follow_up_at}` : 'On Hold'}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-slate-900">{o.customer_name}</div>
                                                    <div className="mt-0.5 flex items-center font-mono text-[11px] text-slate-500">
                                                        <Phone size={11} className="mr-1 text-slate-400" />
                                                        {o.customer_phone}
                                                    </div>
                                                    {(() => {
                                                        const fs = getFraudSummary(o.customer_phone);
                                                        const rate = fs?.overall_success_rate ?? null;
                                                        const tone =
                                                            rate === null
                                                                ? 'border-slate-200 bg-slate-100 text-slate-600'
                                                                : rate >= 80
                                                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                                  : rate >= 50
                                                                    ? 'border-amber-200 bg-amber-50 text-amber-700'
                                                                    : 'border-rose-200 bg-rose-50 text-rose-700';

                                                        return (
                                                            <Link
                                                                href={`/admin/orders/${o.order_number}/details#courier-risk`}
                                                                title="View per-courier overview & all orders for this phone"
                                                                className={`mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition hover:opacity-80 ${tone}`}
                                                            >
                                                                {rate !== null && rate < 50 ? (
                                                                    <AlertTriangle className="h-3 w-3" />
                                                                ) : (
                                                                    <ShieldCheck className="h-3 w-3" />
                                                                )}
                                                                {rate !== null
                                                                    ? `${rate}% Success (${fs?.total_delivered ?? 0}/${fs?.total_parcels ?? 0})`
                                                                    : 'New / Check Risk'}
                                                            </Link>
                                                        );
                                                    })()}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Badge variant="outline" className="uppercase">
                                                            {o.payment_method}
                                                        </Badge>
                                                        <select
                                                            value={o.payment_status}
                                                            onChange={(e) => updatePaymentStatus(o.id, e.target.value)}
                                                            aria-label={`Payment status for ${o.order_number}`}
                                                            className={`h-7 cursor-pointer rounded-md border px-2 text-[11px] font-semibold capitalize focus:border-primary focus:outline-none ${
                                                                o.payment_status === 'paid'
                                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                                    : o.payment_status === 'failed'
                                                                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                                                                      : 'border-input bg-white text-slate-700'
                                                            }`}
                                                        >
                                                            {['unpaid', 'paid', 'failed', 'refunded'].map((ps) => (
                                                                <option key={ps} value={ps}>
                                                                    {ps}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    {o.shipment ? (
                                                        <div>
                                                            <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                                                                <Truck className="h-3.5 w-3.5 text-primary" />
                                                                <span>{o.shipment.courier_name}</span>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => syncCourierStatus(o.id)}
                                                                    disabled={syncingOrderId === o.id}
                                                                    title="Sync latest status from courier API"
                                                                    className="inline-flex cursor-pointer items-center gap-0.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                                                                >
                                                                    <RefreshCw
                                                                        className={`h-2.5 w-2.5 ${syncingOrderId === o.id ? 'animate-spin' : ''}`}
                                                                    />
                                                                    Sync
                                                                </button>
                                                            </div>
                                                            {o.shipment.tracking_number && (
                                                                <div className="font-mono text-[11px] text-slate-500">
                                                                    {o.shipment.tracking_number}
                                                                </div>
                                                            )}
                                                            {o.shipment.status && (
                                                                <span className="mt-0.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-700">
                                                                    Courier: {o.shipment.status.replace(/_/g, ' ')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-[11px] italic text-slate-400">
                                                            Not assigned
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                                                    {formatPrice(o.grand_total)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <select
                                                        value={o.status}
                                                        onChange={(e) => updateStatus(o, e.target.value)}
                                                        aria-label={`Order status for ${o.order_number}`}
                                                        className="h-8 w-full cursor-pointer rounded-lg border border-input bg-card px-2 text-xs font-medium capitalize focus:border-primary focus:outline-none"
                                                    >
                                                        {allowedOptions.map((s) => (
                                                            <option key={s} value={s}>
                                                                {s.replace(/_/g, ' ')}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="px-4 py-3 text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <Link href={`/admin/orders/${o.order_number}/details`}>
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="icon"
                                                                title="Open order details & customer history"
                                                                aria-label="Order details"
                                                            >
                                                                <Pencil />
                                                            </Button>
                                                        </Link>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={() => openCourierModal(o)}
                                                            title={o.shipment ? 'Update courier' : 'Assign courier'}
                                                            aria-label={o.shipment ? 'Update courier' : 'Assign courier'}
                                                        >
                                                            <Truck />
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="icon"
                                                            onClick={() => setInvoiceOrder(o)}
                                                            title="View invoice"
                                                            aria-label="View invoice"
                                                        >
                                                            <FileText />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <Pagination pagination={orders} />
                </Card>
            </div>

            {/* Courier Assignment Modal */}
            <Dialog.Root open={courierModalOpen} onOpenChange={setCourierModalOpen}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <Dialog.Title className="text-lg font-bold text-foreground">
                                    Assign Courier
                                </Dialog.Title>
                                <Dialog.Description className="mt-0.5 text-xs text-muted-foreground">
                                    Order <span className="font-mono font-semibold">{selectedOrder?.order_number}</span> ·{' '}
                                    {selectedOrder?.customer_name}
                                </Dialog.Description>
                            </div>
                            <Dialog.Close asChild>
                                <button
                                    type="button"
                                    className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted"
                                    aria-label="Close modal"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </Dialog.Close>
                        </div>

                        <form onSubmit={submitCourier} className="mt-5 space-y-4">
                            <div className="space-y-1.5">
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

                            <div className="space-y-1.5">
                                <Label htmlFor="tracking_number">Tracking / Consignment ID</Label>
                                <Input
                                    id="tracking_number"
                                    leftIcon={Hash}
                                    value={courierForm.data.tracking_number}
                                    onChange={(e) => courierForm.setData('tracking_number', e.target.value)}
                                    placeholder="e.g. TRK-VX-2026..."
                                    error={courierForm.errors.tracking_number}
                                />
                            </div>

                            {selectedOrder && (validTransitions[selectedOrder.status] ?? []).includes('shipped') && (
                                <Checkbox
                                    checked={courierForm.data.mark_shipped}
                                    onCheckedChange={(c) => courierForm.setData('mark_shipped', Boolean(c))}
                                    label="Mark order as Shipped immediately"
                                />
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => setCourierModalOpen(false)}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" loading={courierForm.processing}>
                                    {courierForm.processing ? 'Saving...' : 'Save Courier'}
                                </Button>
                            </div>
                        </form>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>

            {/* Customer Courier Fraud / Success Rate Modal */}
            <Dialog.Root open={fraudModalOpen} onOpenChange={setFraudModalOpen}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <Dialog.Title className="flex items-center gap-2 text-lg font-bold text-foreground">
                                    <ShieldCheck className="h-5 w-5 text-primary" />
                                    Customer Delivery &amp; Risk Report
                                </Dialog.Title>
                                <Dialog.Description className="mt-0.5 text-xs text-muted-foreground">
                                    {fraudCustomerName} · <span className="font-mono">{fraudDetail?.phone}</span>
                                </Dialog.Description>
                            </div>
                            <Dialog.Close asChild>
                                <button
                                    type="button"
                                    className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted"
                                    aria-label="Close risk modal"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </Dialog.Close>
                        </div>

                        {fraudDetail && (
                            <div className="mt-5 space-y-4">
                                {/* Overall Summary */}
                                <div className="rounded-xl border border-border bg-slate-50/70 p-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <div className="text-xs font-medium text-slate-500">
                                                Overall Delivery Success
                                            </div>
                                            <div className="mt-0.5 text-2xl font-bold text-slate-900">
                                                {fraudDetail.overall_success_rate !== null
                                                    ? `${fraudDetail.overall_success_rate}%`
                                                    : 'No History'}
                                            </div>
                                        </div>
                                        <span
                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
                                                fraudDetail.overall_success_rate === null
                                                    ? 'border-slate-200 bg-white text-slate-600'
                                                    : fraudDetail.overall_success_rate >= 80
                                                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                      : fraudDetail.overall_success_rate >= 50
                                                        ? 'border-amber-200 bg-amber-50 text-amber-700'
                                                        : 'border-rose-200 bg-rose-50 text-rose-700'
                                            }`}
                                        >
                                            {fraudDetail.overall_success_rate !== null &&
                                            fraudDetail.overall_success_rate < 50 ? (
                                                <AlertTriangle className="h-3.5 w-3.5" />
                                            ) : (
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                            )}
                                            {fraudDetail.risk_level.replace(/_/g, ' ')}
                                        </span>
                                    </div>

                                    {fraudDetail.overall_success_rate !== null && (
                                        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                            <div
                                                className={`h-full rounded-full transition-all ${
                                                    fraudDetail.overall_success_rate >= 80
                                                        ? 'bg-emerald-500'
                                                        : fraudDetail.overall_success_rate >= 50
                                                          ? 'bg-amber-500'
                                                          : 'bg-rose-500'
                                                }`}
                                                style={{ width: `${fraudDetail.overall_success_rate}%` }}
                                            />
                                        </div>
                                    )}

                                    <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                                        <div className="rounded-lg border border-slate-200 bg-white py-2">
                                            <div className="text-[11px] text-slate-500">Total Parcels</div>
                                            <div className="font-bold text-slate-900">{fraudDetail.total_parcels}</div>
                                        </div>
                                        <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 py-2">
                                            <div className="text-[11px] text-emerald-700">Delivered</div>
                                            <div className="font-bold text-emerald-800">{fraudDetail.total_delivered}</div>
                                        </div>
                                        <div className="rounded-lg border border-rose-100 bg-rose-50/50 py-2">
                                            <div className="text-[11px] text-rose-700">Cancelled</div>
                                            <div className="font-bold text-rose-800">{fraudDetail.total_cancelled}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Per-Courier Breakdown */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-700">
                                        <span>Courier Breakdown</span>
                                        <span className="font-normal text-slate-400">
                                            Source: {fraudDetail.source === 'api' ? '3rd-Party API' : 'Local History'}
                                        </span>
                                    </div>
                                    {Object.keys(fraudDetail.couriers).length === 0 ? (
                                        <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                                            No per-courier parcel records found for this phone number yet.
                                        </div>
                                    ) : (
                                        <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                                            {Object.entries(fraudDetail.couriers).map(([name, stats]) => (
                                                <div
                                                    key={name}
                                                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                                                >
                                                    <div>
                                                        <div className="font-semibold text-slate-900">{name}</div>
                                                        <div className="text-[11px] text-slate-500">
                                                            Total: {stats.total} · Delivered:{' '}
                                                            <span className="font-medium text-emerald-600">
                                                                {stats.delivered}
                                                            </span>{' '}
                                                            · Cancelled:{' '}
                                                            <span className="font-medium text-rose-600">
                                                                {stats.cancelled}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <div
                                                            className={`font-mono text-sm font-bold ${
                                                                stats.success_rate >= 80
                                                                    ? 'text-emerald-600'
                                                                    : stats.success_rate >= 50
                                                                      ? 'text-amber-600'
                                                                      : 'text-rose-600'
                                                            }`}
                                                        >
                                                            {stats.success_rate}%
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={refreshFraudCheck}
                                        loading={fraudRefreshing}
                                        className="gap-1.5"
                                    >
                                        <RefreshCw className="h-3.5 w-3.5" />
                                        {fraudRefreshing ? 'Checking...' : 'Refresh from API'}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() => setFraudModalOpen(false)}
                                    >
                                        Close
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>

            {/* Edit Order Modal */}
            <Dialog.Root open={editModalOpen} onOpenChange={setEditModalOpen}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-full max-w-3xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-border bg-card shadow-2xl">
                        <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
                            <div>
                                <Dialog.Title className="flex items-center gap-2 text-lg font-bold text-foreground">
                                    <Pencil className="h-4 w-4 text-primary" />
                                    Edit Order {editingOrder?.order_number}
                                </Dialog.Title>
                                <Dialog.Description className="mt-0.5 text-xs text-muted-foreground">
                                    Update customer name, phone, shipping address, or add/remove products.
                                </Dialog.Description>
                            </div>
                            <Dialog.Close asChild>
                                <button
                                    type="button"
                                    className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted"
                                    aria-label="Close edit order modal"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </Dialog.Close>
                        </div>

                        <form onSubmit={submitEditOrder} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                            {editError && (
                                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                                    {editError}
                                </div>
                            )}

                            {/* Customer Details */}
                            <div>
                                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Customer Information
                                </h3>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_customer_name" required>
                                            Customer Name
                                        </Label>
                                        <Input
                                            id="edit_customer_name"
                                            leftIcon={User}
                                            value={editCustomerName}
                                            onChange={(e) => setEditCustomerName(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_customer_phone" required>
                                            Phone Number
                                        </Label>
                                        <Input
                                            id="edit_customer_phone"
                                            leftIcon={Phone}
                                            value={editCustomerPhone}
                                            onChange={(e) => setEditCustomerPhone(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_customer_email">Email (Optional)</Label>
                                        <Input
                                            id="edit_customer_email"
                                            type="email"
                                            leftIcon={Mail}
                                            value={editCustomerEmail}
                                            onChange={(e) => setEditCustomerEmail(e.target.value)}
                                            placeholder="customer@example.com"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Shipping Address */}
                            <div>
                                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Shipping Address
                                </h3>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                    <div className="space-y-1 sm:col-span-3">
                                        <Label htmlFor="edit_address_line_1" required>
                                            Address (House, Road, Street)
                                        </Label>
                                        <Input
                                            id="edit_address_line_1"
                                            leftIcon={MapPin}
                                            placeholder="House, road, block..."
                                            value={editAddressLine1}
                                            onChange={(e) => setEditAddressLine1(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_district">Division</Label>
                                        <SearchableSelect
                                            id="edit_district"
                                            leftIcon={MapPin}
                                            value={editDistrict}
                                            onChange={(val) => {
                                                setEditDistrict(val);
                                                setEditCity('');
                                                setEditArea('');
                                            }}
                                            placeholder="Select division..."
                                            options={divisionOptions}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_city" required>
                                            City / District
                                        </Label>
                                        <SearchableSelect
                                            id="edit_city"
                                            leftIcon={MapPin}
                                            value={editCity}
                                            onChange={(val) => {
                                                setEditCity(val);
                                                setEditArea('');
                                            }}
                                            placeholder="Select district..."
                                            disabled={!editDistrict}
                                            options={districtOptions}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="edit_area">Thana / Upazila / Area</Label>
                                        <SearchableSelect
                                            id="edit_area"
                                            leftIcon={MapPin}
                                            value={editArea}
                                            onChange={setEditArea}
                                            placeholder="Select thana/upazila..."
                                            disabled={!editCity}
                                            allowClear
                                            options={thanaOptions}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Add Product + Order Items */}
                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Order Products ({editItems.length})
                                    </h3>
                                </div>

                                <div className="relative mb-3">
                                    <Input
                                        leftIcon={Search}
                                        value={productSearch}
                                        onChange={(e) => handleSearchProducts(e.target.value)}
                                        placeholder="Search product by name or SKU to add..."
                                    />
                                    {(searchingProducts || productResults.length > 0) && (
                                        <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                                            {searchingProducts ? (
                                                <div className="px-3 py-2.5 text-xs text-slate-400">Searching...</div>
                                            ) : (
                                                productResults.map((cand, idx) => (
                                                    <button
                                                        key={`${cand.product_id}-${cand.product_variant_id ?? 'base'}-${idx}`}
                                                        type="button"
                                                        onClick={() => addProductToEditOrder(cand)}
                                                        className="flex w-full cursor-pointer items-center justify-between border-b border-slate-100 px-3 py-2 text-left text-xs last:border-0 hover:bg-indigo-50/60"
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
                                                            <span className="rounded bg-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                                                                + Add
                                                            </span>
                                                        </div>
                                                    </button>
                                                ))
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="overflow-hidden rounded-xl border border-slate-200">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                                            <tr>
                                                <th className="px-3 py-2">Product</th>
                                                <th className="w-28 px-3 py-2">Unit Price</th>
                                                <th className="w-28 px-3 py-2 text-center">Qty</th>
                                                <th className="w-24 px-3 py-2 text-right">Total</th>
                                                <th className="w-10 px-2 py-2"></th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {editItems.map((item, idx) => (
                                                <tr key={`${item.product_id}-${item.product_variant_id ?? 'base'}-${idx}`}>
                                                    <td className="px-3 py-2">
                                                        <div className="font-semibold text-slate-900">
                                                            {item.product_name}
                                                        </div>
                                                        {item.variant_name && (
                                                            <div className="text-[11px] text-slate-500">
                                                                {item.variant_name}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 font-mono font-medium text-slate-700">
                                                        {formatPrice(item.unit_price)}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <div className="flex items-center justify-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    updateEditItem(idx, {
                                                                        quantity: Math.max(1, item.quantity - 1),
                                                                    })
                                                                }
                                                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-slate-200 hover:bg-slate-100"
                                                            >
                                                                <Minus className="h-3 w-3" />
                                                            </button>
                                                            <input
                                                                type="number"
                                                                min={1}
                                                                value={item.quantity}
                                                                onChange={(e) =>
                                                                    updateEditItem(idx, {
                                                                        quantity: Math.max(1, Number(e.target.value || 1)),
                                                                    })
                                                                }
                                                                className="h-6 w-12 rounded border border-slate-200 text-center font-mono text-xs focus:border-primary focus:outline-none"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    updateEditItem(idx, {
                                                                        quantity: item.quantity + 1,
                                                                    })
                                                                }
                                                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-slate-200 hover:bg-slate-100"
                                                            >
                                                                <Plus className="h-3 w-3" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-mono font-semibold text-slate-900">
                                                        {formatPrice(item.unit_price * item.quantity)}
                                                    </td>
                                                    <td className="px-2 py-2 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => removeEditItem(idx)}
                                                            disabled={editItems.length <= 1}
                                                            title="Remove item"
                                                            className="cursor-pointer rounded p-1 text-rose-500 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-30"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Charges, Payment & Notes */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div className="space-y-1">
                                    <Label htmlFor="edit_payment_method">Payment Method</Label>
                                    <SearchableSelect
                                        id="edit_payment_method"
                                        leftIcon={CreditCard}
                                        value={editPaymentMethod}
                                        onChange={setEditPaymentMethod}
                                        placeholder="Select payment method..."
                                        options={[
                                            { value: 'cod', label: 'Cash on Delivery (COD)' },
                                            { value: 'bkash', label: 'bKash' },
                                            { value: 'sslcommerz', label: 'SSLCommerz' },
                                        ]}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="edit_shipping_charge">Shipping Charge (৳)</Label>
                                    <Input
                                        id="edit_shipping_charge"
                                        type="number"
                                        min={0}
                                        leftIcon={Truck}
                                        placeholder="0"
                                        value={editShippingCharge}
                                        onChange={(e) => setEditShippingCharge(Number(e.target.value || 0))}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="edit_discount_amount">Discount (৳)</Label>
                                    <Input
                                        id="edit_discount_amount"
                                        type="number"
                                        min={0}
                                        leftIcon={Tag}
                                        placeholder="0"
                                        value={editDiscountAmount}
                                        onChange={(e) => setEditDiscountAmount(Number(e.target.value || 0))}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="space-y-1">
                                    <Label htmlFor="edit_status">Order Status</Label>
                                    <SearchableSelect
                                        id="edit_status"
                                        leftIcon={CheckCircle2}
                                        value={editStatus}
                                        onChange={setEditStatus}
                                        placeholder="Select order status..."
                                        options={[
                                            { value: 'pending', label: 'Pending' },
                                            { value: 'confirmed', label: 'Confirmed' },
                                            { value: 'on_hold', label: 'On Hold (Deliver Later)' },
                                            { value: 'processing', label: 'Processing' },
                                            { value: 'packed', label: 'Packed' },
                                            { value: 'shipped', label: 'Shipped' },
                                            { value: 'out_for_delivery', label: 'Out for Delivery' },
                                            { value: 'delivered', label: 'Delivered' },
                                            { value: 'cancelled', label: 'Cancelled' },
                                        ]}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="edit_follow_up_at">
                                        Scheduled / Follow-up Date (e.g. 4-5 days later)
                                    </Label>
                                    <Input
                                        id="edit_follow_up_at"
                                        type="date"
                                        leftIcon={Calendar}
                                        value={editFollowUpAt}
                                        onChange={(e) => setEditFollowUpAt(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="edit_notes">Order Notes</Label>
                                <Textarea
                                    id="edit_notes"
                                    leftIcon={MessageSquare}
                                    rows={2}
                                    value={editNotes}
                                    onChange={(e) => setEditNotes(e.target.value)}
                                    placeholder="Customer call note, delivery instruction..."
                                />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
                                <div className="space-y-0.5 text-slate-600">
                                    <div>
                                        Subtotal: <span className="font-mono font-semibold text-slate-900">{formatPrice(editSubtotal)}</span>
                                    </div>
                                    <div>
                                        Grand Total:{' '}
                                        <span className="font-mono text-base font-bold text-primary">
                                            {formatPrice(editGrandTotal)}
                                        </span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() => setEditModalOpen(false)}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" loading={editSaving}>
                                        {editSaving ? 'Saving...' : 'Save Order Changes'}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>

            <OrderInvoiceModal
                orderId={invoiceOrder?.id ?? null}
                initialOrder={invoiceOrder as never}
                onClose={() => setInvoiceOrder(null)}
            />
        </AdminLayout>
    );
}
