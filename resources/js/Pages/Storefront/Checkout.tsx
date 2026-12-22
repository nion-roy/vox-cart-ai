import React, { useEffect, useMemo, useState } from 'react';
import { Link, usePage, router } from '@inertiajs/react';
import { extractApiError } from '@/services/apiClient';
import { cartApi, emitCartUpdated } from '@/services/cartApi';
import { checkoutApi } from '@/services/checkoutApi';
import {
    MapPin,
    Truck,
    CreditCard,
    ShieldCheck,
    ShoppingBag,
    CheckCircle2,
    Tag,
    User,
    Phone,
    Mail,
    Home,
    MessageSquare,
    Banknote,
    Smartphone,
    Landmark,
    X,
    Pencil,
} from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { RadioGroup, RadioCardOption } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { CheckoutAddressModal } from '@/components/storefront/CheckoutAddressModal';
import { useToast } from '@/components/shared/ToastProvider';
import { formatPrice, formatVariantLabel } from '@/lib/utils';
import bdLocations from '@/data/bdLocations.json';
import type { Cart, PageProps, UserAddress } from '@/types';

interface ShippingMethod {
    id: number;
    name: string;
    code: string;
    charge: number;
    estimated_days?: string | null;
}

interface CheckoutProps {
    cart: Cart;
    shippingMethods: ShippingMethod[];
    addresses: UserAddress[];
}

export default function Checkout({ cart: initialCart, shippingMethods = [], addresses = [] }: CheckoutProps) {
    const { auth, app } = usePage<PageProps>().props;
    const { toast } = useToast();
    const defaultAddr = Array.isArray(addresses)
        ? (addresses.find((a) => a.is_default_shipping) ?? addresses[0])
        : undefined;

    const [cart, setCart] = useState<Cart>(initialCart);
    const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>(Array.isArray(addresses) ? addresses : []);
    const [selectedAddressId, setSelectedAddressId] = useState<number | null>(defaultAddr?.id ?? null);
    const [addressModalOpen, setAddressModalOpen] = useState<boolean>(false);
    const isReadOnly = savedAddresses.length > 0 && selectedAddressId !== null;
    const [customerName, setCustomerName] = useState(defaultAddr?.recipient_name ?? auth.user?.name ?? '');
    const [customerEmail, setCustomerEmail] = useState(auth.user?.email ?? '');
    const [customerPhone, setCustomerPhone] = useState(defaultAddr?.phone ?? auth.user?.phone ?? '');
    const [addressLine1, setAddressLine1] = useState(defaultAddr?.address_line_1 ?? '');
    const findDivisionByDistrict = (districtName: string) =>
        bdLocations.divisions.find((div) =>
            div.districts.some((d) => d.name.toLowerCase() === districtName.toLowerCase())
        );

    const initialDivision =
        defaultAddr?.area ??
        (defaultAddr?.city ? findDivisionByDistrict(defaultAddr.city)?.name : undefined) ??
        bdLocations.divisions[0].name;
    const initialDistrict = defaultAddr?.city ?? bdLocations.divisions[0].districts[0].name;
    const initialThana = defaultAddr?.district ?? bdLocations.divisions[0].districts[0].thanas[0];

    const [division, setDivision] = useState(initialDivision);
    const [district, setDistrict] = useState(initialDistrict);
    const [thana, setThana] = useState(initialThana);

    const selectedDivisionObj = useMemo(
        () =>
            bdLocations.divisions.find((d) => d.name.toLowerCase() === division.toLowerCase()) ??
            bdLocations.divisions[0],
        [division]
    );
    const availableDistricts = selectedDivisionObj.districts;
    const selectedDistrictObj = useMemo(
        () =>
            availableDistricts.find((d) => d.name.toLowerCase() === district.toLowerCase()) ??
            availableDistricts[0],
        [availableDistricts, district]
    );
    const availableThanas = selectedDistrictObj?.thanas ?? [];

    const divisionOptions = useMemo(
        () => bdLocations.divisions.map((d) => ({ value: d.name, label: d.name })),
        []
    );
    const districtOptions = useMemo(
        () => availableDistricts.map((d) => ({ value: d.name, label: d.name })),
        [availableDistricts]
    );
    const thanaOptions = useMemo(
        () => availableThanas.map((t) => ({ value: t, label: t })),
        [availableThanas]
    );

    const [shippingMethodId, setShippingMethodId] = useState<number | null>(shippingMethods[0]?.id ?? null);
    const [paymentMethod, setPaymentMethod] = useState<'cod' | 'sslcommerz' | 'bkash'>('cod');
    const [couponCode, setCouponCode] = useState(initialCart.coupon_code ?? '');
    const [applyingCoupon, setApplyingCoupon] = useState(false);
    const [notes, setNotes] = useState('');
    const [agreedTerms, setAgreedTerms] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const normalizeLocationAlias = (raw: string): string => {
            const trimmed = raw.trim().toLowerCase();
            const aliases: Record<string, string> = {
                chittagong: 'Chattogram',
                comilla: 'Cumilla',
                bogra: 'Bogura',
                jessore: 'Jashore',
                barisal: 'Barishal',
                'ঢাকা': 'Dhaka',
                'চট্টগ্রাম': 'Chattogram',
                'সিলেট': 'Sylhet',
                'রাজশাহী': 'Rajshahi',
                'খুলনা': 'Khulna',
                'বরিশাল': 'Barishal',
                'রংপুর': 'Rangpur',
                'ময়মনসিংহ': 'Mymensingh',
                'ময়মনসিংহ': 'Mymensingh',
                'গাজীপুর': 'Gazipur',
                'নারায়ণগঞ্জ': 'Narayanganj',
                'নারায়ণগঞ্জ': 'Narayanganj',
                'কুমিল্লা': 'Cumilla',
                'বগুড়া': 'Bogura',
                'বগুড়া': 'Bogura',
                'যশোর': 'Jashore',
                'মিরপুর': 'Mirpur',
                'উত্তরা': 'Uttara',
                'ধানমন্ডি': 'Dhanmondi',
                'গুলশান': 'Gulshan',
                'বনানী': 'Banani',
                'সাভার': 'Savar',
                'মোহাম্মদপুর': 'Mohammadpur',
            };
            return aliases[trimmed] ?? raw.trim();
        };

        const findByThanaName = (thanaNeedle: string) => {
            const norm = normalizeLocationAlias(thanaNeedle).toLowerCase();
            for (const div of bdLocations.divisions) {
                for (const dist of div.districts) {
                    const matched = dist.thanas.find(
                        (t) => t.toLowerCase() === norm || norm.includes(t.toLowerCase())
                    );
                    if (matched) {
                        return { div, dist, thana: matched };
                    }
                }
            }
            return null;
        };

        const applyDraft = (fields: Record<string, string>) => {
            if (fields.customer_name) setCustomerName(fields.customer_name);
            if (fields.customer_phone) setCustomerPhone(fields.customer_phone);
            if (fields.customer_email) setCustomerEmail(fields.customer_email);
            if (fields.address_line_1) setAddressLine1(fields.address_line_1);

            const cityNorm = fields.city ? normalizeLocationAlias(fields.city) : '';
            const thanaNorm = fields.thana ? normalizeLocationAlias(fields.thana) : '';
            const divNorm = fields.division ? normalizeLocationAlias(fields.division) : '';
            const addrNorm = normalizeLocationAlias(fields.address_line_1 ?? '').toLowerCase();

            const matchedDivByCity = cityNorm ? findDivisionByDistrict(cityNorm) : undefined;
            const matchedByThana = thanaNorm
                ? findByThanaName(thanaNorm)
                : addrNorm
                  ? findByThanaName(addrNorm)
                  : null;

            if (matchedDivByCity) {
                const matchedDist =
                    matchedDivByCity.districts.find((d) => d.name.toLowerCase() === cityNorm.toLowerCase()) ??
                    matchedDivByCity.districts[0];
                setDivision(matchedDivByCity.name);
                setDistrict(matchedDist.name);
                const resolvedThana =
                    (thanaNorm
                        ? matchedDist.thanas.find((t) => t.toLowerCase() === thanaNorm.toLowerCase())
                        : undefined) ??
                    matchedDist.thanas.find((t) => addrNorm.includes(t.toLowerCase())) ??
                    (matchedByThana && matchedByThana.dist.name === matchedDist.name ? matchedByThana.thana : undefined) ??
                    matchedDist.thanas[0] ??
                    '';
                setThana(resolvedThana);
            } else if (matchedByThana) {
                setDivision(matchedByThana.div.name);
                setDistrict(matchedByThana.dist.name);
                setThana(matchedByThana.thana);
            } else if (divNorm) {
                const matchedDiv = bdLocations.divisions.find((d) => d.name.toLowerCase() === divNorm.toLowerCase());
                if (matchedDiv) {
                    setDivision(matchedDiv.name);
                    setDistrict(matchedDiv.districts[0].name);
                    setThana(matchedDiv.districts[0].thanas[0] ?? '');
                }
            } else if (cityNorm) {
                setDistrict(cityNorm);
            }

            if (fields.payment_method && ['cod', 'sslcommerz', 'bkash'].includes(fields.payment_method)) {
                setPaymentMethod(fields.payment_method as 'cod' | 'sslcommerz' | 'bkash');
            }
        };

        try {
            const saved = window.sessionStorage.getItem('voxcart_checkout_draft');
            if (saved) {
                applyDraft(JSON.parse(saved) as Record<string, string>);
            }
        } catch {
            // ignore storage errors
        }

        const handler = (event: Event) => {
            const custom = event as CustomEvent<Record<string, string>>;
            if (custom.detail) {
                applyDraft(custom.detail);
            }
        };

        window.addEventListener('voxcart:checkout-update', handler);
        return () => window.removeEventListener('voxcart:checkout-update', handler);
    }, []);

    useEffect(() => {
        if (cart.items.length === 0) return;
        const digits = customerPhone.replace(/\D+/g, '');
        if (digits.length < 10) return;

        const timer = window.setTimeout(() => {
            checkoutApi
                .captureLead({
                    customer_name: customerName || null,
                    customer_phone: customerPhone,
                    customer_email: customerEmail || null,
                    address_line_1: addressLine1 || null,
                    district: thana || null,
                    city: district || null,
                })
                .catch(() => {});
        }, 700);

        return () => window.clearTimeout(timer);
    }, [customerPhone, customerName, customerEmail, addressLine1, thana, district, cart.items.length]);

    const selectSavedAddress = (addr: UserAddress) => {
        setSelectedAddressId(addr.id);
        setCustomerName(addr.recipient_name);
        setCustomerPhone(addr.phone);
        setAddressLine1(addr.address_line_1);

        const matchedDiv = findDivisionByDistrict(addr.city);
        if (matchedDiv) {
            const matchedDist =
                matchedDiv.districts.find((d) => d.name.toLowerCase() === addr.city.toLowerCase()) ??
                matchedDiv.districts[0];
            setDivision(matchedDiv.name);
            setDistrict(matchedDist.name);
            const matchedThana =
                matchedDist.thanas.find((t) => t.toLowerCase() === (addr.district ?? '').toLowerCase()) ??
                matchedDist.thanas[0] ??
                '';
            setThana(matchedThana);
        } else {
            setDistrict(addr.city);
            setThana(addr.district ?? '');
        }
    };

    const handleApplyCoupon = async () => {
        if (!couponCode.trim()) return;
        setApplyingCoupon(true);
        try {
            setCart(await cartApi.applyCoupon(couponCode));
            toast('Coupon applied', 'Discount has been updated.', 'success');
        } catch (err: unknown) {
            toast('Coupon error', extractApiError(err, 'Invalid coupon.'), 'error');
        } finally {
            setApplyingCoupon(false);
        }
    };

    const handleRemoveCoupon = async () => {
        setApplyingCoupon(true);
        try {
            setCart(await cartApi.removeCoupon());
            setCouponCode('');
            toast('Coupon removed', 'Coupon discount has been removed.', 'info');
        } catch (err: unknown) {
            toast('Coupon error', extractApiError(err, 'Could not remove coupon.'), 'error');
        } finally {
            setApplyingCoupon(false);
        }
    };

    const handleShippingChange = async (nextId: number) => {
        setShippingMethodId(nextId);
        try {
            setCart(await cartApi.updateShipping(nextId));
        } catch (err: unknown) {
            toast('Shipping error', extractApiError(err, 'Could not update shipping.'), 'error');
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!agreedTerms) {
            toast('Terms required', 'Please agree to the order terms before placing your order.', 'error');
            return;
        }
        setSubmitting(true);
        try {
            const idempotencyKey = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
            const order = await checkoutApi.placeOrder({
                idempotency_key: idempotencyKey,
                customer_name: customerName,
                customer_email: customerEmail || null,
                customer_phone: customerPhone,
                payment_method: paymentMethod,
                shipping_method_id: shippingMethodId,
                notes,
                shipping_address: {
                    recipient_name: customerName,
                    phone: customerPhone,
                    address_line_1: addressLine1,
                    area: division,
                    district: thana,
                    city: district,
                    country: 'Bangladesh',
                },
            });

            emitCartUpdated({ items_count: 0 });
            if (paymentMethod !== 'cod') {
                const payRes = await checkoutApi.initiatePayment(order.id, paymentMethod);
                if (payRes.redirect_url) {
                    window.location.href = payRes.redirect_url;
                    return;
                }
            }

            toast('Order confirmed!', `Order ${order.order_number} placed successfully.`, 'success');
            router.visit(`/checkout/success/${order.order_number}`);
        } catch (err: unknown) {
            toast('Checkout error', extractApiError(err, 'Checkout failed.'), 'error');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppLayout title="Checkout" cartCount={cart.items_count}>
            <div className="mx-auto w-full max-w-7xl overflow-x-clip px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
                <Breadcrumb
                    className="mb-3"
                    items={[
                        { label: 'Shopping Cart', href: '/cart' },
                        { label: 'Checkout' },
                    ]}
                />
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
                    <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-3xl">
                        Secure Checkout
                    </h1>
                    <Badge variant="success" className="shrink-0 gap-1.5 px-2.5 py-1 text-xs">
                        <ShieldCheck className="h-3.5 w-3.5" /> 100% Protected Order
                    </Badge>
                </div>

                <form onSubmit={handleSubmit} className="grid min-w-0 gap-6 lg:grid-cols-12 lg:gap-8">
                    <div className="min-w-0 space-y-5 sm:space-y-6 lg:col-span-8">
                        <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-6">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <MapPin className="h-5 w-5 text-primary" />
                                    <h2 className="text-base font-semibold text-foreground">1. Delivery Details</h2>
                                </div>
                                {savedAddresses.length > 0 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="gap-1.5"
                                        onClick={() => setAddressModalOpen(true)}
                                    >
                                        <Pencil className="h-3.5 w-3.5 text-primary" />
                                        Change
                                    </Button>
                                )}
                            </div>

                            <div className="space-y-4">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="customer_name" required>Full Name</Label>
                                        <Input
                                            id="customer_name"
                                            leftIcon={User}
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            placeholder="Enter your full name"
                                            readOnly={isReadOnly}
                                            className={isReadOnly ? 'bg-muted/40 text-muted-foreground' : ''}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="customer_phone" required>Mobile Number</Label>
                                        <Input
                                            id="customer_phone"
                                            leftIcon={Phone}
                                            value={customerPhone}
                                            onChange={(e) => setCustomerPhone(e.target.value)}
                                            placeholder="01XXXXXXXXX"
                                            readOnly={isReadOnly}
                                            className={isReadOnly ? 'bg-muted/40 text-muted-foreground' : ''}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="customer_email">Email Address (Optional)</Label>
                                    <Input
                                        id="customer_email"
                                        type="email"
                                        leftIcon={Mail}
                                        value={customerEmail}
                                        onChange={(e) => setCustomerEmail(e.target.value)}
                                        placeholder="you@example.com (optional)"
                                        readOnly={isReadOnly}
                                        className={isReadOnly ? 'bg-muted/40 text-muted-foreground' : ''}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="address_line_1" required>Street / House / Road</Label>
                                    <Input
                                        id="address_line_1"
                                        leftIcon={Home}
                                        value={addressLine1}
                                        onChange={(e) => setAddressLine1(e.target.value)}
                                        placeholder="House 12, Road 4, Block B"
                                        readOnly={isReadOnly}
                                        className={isReadOnly ? 'bg-muted/40 text-muted-foreground' : ''}
                                        required
                                    />
                                </div>
                                <div className="grid gap-4 sm:grid-cols-3">
                                    <div className="min-w-0 space-y-1.5">
                                        <Label htmlFor="division" required>Division</Label>
                                        <SearchableSelect
                                            id="division"
                                            leftIcon={MapPin}
                                            disabled={isReadOnly}
                                            value={selectedDivisionObj.name}
                                            placeholder="Select division..."
                                            searchPlaceholder="Search division..."
                                            options={divisionOptions}
                                            onChange={(val) => {
                                                const nextDiv =
                                                    bdLocations.divisions.find((d) => d.name === val) ??
                                                    bdLocations.divisions[0];
                                                const nextDist = nextDiv.districts[0];
                                                setDivision(nextDiv.name);
                                                setDistrict(nextDist?.name ?? '');
                                                setThana(nextDist?.thanas[0] ?? '');
                                            }}
                                        />
                                    </div>
                                    <div className="min-w-0 space-y-1.5">
                                        <Label htmlFor="district" required>District (Jela)</Label>
                                        <SearchableSelect
                                            id="district"
                                            leftIcon={MapPin}
                                            disabled={isReadOnly}
                                            value={selectedDistrictObj?.name ?? ''}
                                            placeholder="Select district..."
                                            searchPlaceholder="Search district..."
                                            options={districtOptions}
                                            onChange={(val) => {
                                                const nextDist = availableDistricts.find((d) => d.name === val);
                                                setDistrict(nextDist?.name ?? '');
                                                setThana(nextDist?.thanas[0] ?? '');
                                            }}
                                        />
                                    </div>
                                    <div className="min-w-0 space-y-1.5">
                                        <Label htmlFor="thana" required>Thana / Upazila</Label>
                                        <SearchableSelect
                                            id="thana"
                                            leftIcon={MapPin}
                                            disabled={isReadOnly}
                                            value={availableThanas.includes(thana) ? thana : (availableThanas[0] ?? '')}
                                            placeholder="Select thana..."
                                            searchPlaceholder="Search thana..."
                                            options={thanaOptions}
                                            onChange={(val) => setThana(val)}
                                        />
                                    </div>
                                </div>
                            </div>
                        </section>

                        {shippingMethods.length > 0 && (
                            <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-6">
                                <div className="mb-4 flex items-center gap-2">
                                    <Truck className="h-5 w-5 text-primary" />
                                    <h2 className="text-base font-semibold text-foreground">2. Delivery Method</h2>
                                </div>
                                <RadioGroup
                                    value={shippingMethodId ? String(shippingMethodId) : ''}
                                    onValueChange={(val) => handleShippingChange(Number(val))}
                                    className="sm:grid-cols-2"
                                >
                                    {shippingMethods.map((m) => (
                                        <RadioCardOption
                                            key={m.id}
                                            value={String(m.id)}
                                            selected={shippingMethodId === m.id}
                                            label={m.name}
                                            description={m.estimated_days ?? undefined}
                                            rightText={formatPrice(m.charge, app.currencySymbol)}
                                            icon={Truck}
                                        />
                                    ))}
                                </RadioGroup>
                            </section>
                        )}

                        <section className="rounded-2xl border border-border bg-card p-4 shadow-2xs sm:p-6">
                            <div className="mb-4 flex items-center gap-2">
                                <CreditCard className="h-5 w-5 text-primary" />
                                <h2 className="text-base font-semibold text-foreground">3. Payment Method</h2>
                            </div>
                            <RadioGroup
                                value={paymentMethod}
                                onValueChange={(val) => setPaymentMethod(val as 'cod' | 'sslcommerz' | 'bkash')}
                                className="sm:grid-cols-3"
                            >
                                <RadioCardOption
                                    value="cod"
                                    selected={paymentMethod === 'cod'}
                                    label="Cash on Delivery"
                                    description="Pay when you receive"
                                    icon={Banknote}
                                />
                                <RadioCardOption
                                    value="bkash"
                                    selected={paymentMethod === 'bkash'}
                                    label="bKash"
                                    description="Instant mobile wallet"
                                    icon={Smartphone}
                                />
                                <RadioCardOption
                                    value="sslcommerz"
                                    selected={paymentMethod === 'sslcommerz'}
                                    label="SSLCommerz"
                                    description="Cards & NetBanking"
                                    icon={Landmark}
                                />
                            </RadioGroup>

                            <div className="mt-4 space-y-1.5">
                                <Label htmlFor="notes">Order Notes (Optional)</Label>
                                <Textarea
                                    id="notes"
                                    leftIcon={MessageSquare}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Call before delivery, landmark info, preferred time..."
                                />
                            </div>
                        </section>
                    </div>

                    <aside className="min-w-0 lg:sticky lg:top-32 lg:col-span-4 lg:self-start">
                        <div className="space-y-5 rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-6">
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                                    <ShoppingBag className="h-4 w-4 text-primary" /> Order Summary
                                </h2>
                                <span className="text-xs text-muted-foreground">{cart.items_count} item(s)</span>
                            </div>

                            <div className="max-h-60 space-y-3 overflow-y-auto pr-1 text-sm">
                                {cart.items.map((item) => (
                                    <div key={item.id} className="flex items-center gap-3">
                                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                            {item.image_url && (
                                                <img
                                                    src={item.image_url}
                                                    alt={item.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-medium text-foreground">{item.name}</p>
                                            {formatVariantLabel(item.variant_name, item.variant_attributes) && (
                                                <p className="text-xs leading-relaxed text-muted-foreground break-words">
                                                    {formatVariantLabel(item.variant_name, item.variant_attributes)}
                                                </p>
                                            )}
                                            <p className="text-xs text-muted-foreground">
                                                Qty: {item.quantity} × {formatPrice(item.unit_price, app.currencySymbol)}
                                            </p>
                                        </div>
                                        <span className="font-semibold text-foreground">
                                            {formatPrice(item.line_total, app.currencySymbol)}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 border-t border-border pt-4">
                                <Input
                                    leftIcon={Tag}
                                    value={couponCode}
                                    onChange={(e) => setCouponCode(e.target.value)}
                                    placeholder="Coupon (e.g. VOX10)"
                                    className="text-xs"
                                    disabled={Boolean(cart.coupon_code)}
                                />
                                {cart.coupon_code ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleRemoveCoupon}
                                        loading={applyingCoupon}
                                        className="h-10 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    >
                                        <X className="h-4 w-4" />
                                        Remove
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleApplyCoupon}
                                        loading={applyingCoupon}
                                        disabled={!couponCode.trim() || applyingCoupon}
                                        className="h-10 shrink-0"
                                    >
                                        Apply
                                    </Button>
                                )}
                            </div>

                            <dl className="space-y-2 border-t border-border pt-4 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-muted-foreground">Subtotal</dt>
                                    <dd className="font-medium">{formatPrice(cart.subtotal, app.currencySymbol)}</dd>
                                </div>
                                {cart.discount_amount > 0 && (
                                    <div className="flex justify-between text-emerald-700">
                                        <dt>Discount ({cart.coupon_code})</dt>
                                        <dd>-{formatPrice(cart.discount_amount, app.currencySymbol)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between">
                                    <dt className="text-muted-foreground">Shipping</dt>
                                    <dd className="font-medium">{formatPrice(cart.shipping_charge, app.currencySymbol)}</dd>
                                </div>
                                {cart.tax_amount > 0 && (
                                    <div className="flex justify-between">
                                        <dt className="text-muted-foreground">Tax</dt>
                                        <dd className="font-medium">{formatPrice(cart.tax_amount, app.currencySymbol)}</dd>
                                    </div>
                                )}
                                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-foreground">
                                    <dt>Payable Total</dt>
                                    <dd className="text-primary">{formatPrice(cart.grand_total, app.currencySymbol)}</dd>
                                </div>
                            </dl>

                            <Checkbox
                                checked={agreedTerms}
                                onCheckedChange={(checked) => setAgreedTerms(Boolean(checked))}
                                label="I confirm my delivery details"
                                description="Prices and stock are verified on the server."
                            />

                            <Button
                                type="submit"
                                size="lg"
                                className="w-full"
                                loading={submitting}
                                disabled={cart.items.length === 0}
                            >
                                <CheckCircle2 />
                                {submitting ? 'Confirming Order...' : 'Confirm & Place Order'}
                            </Button>
                        </div>
                    </aside>
                </form>

                <CheckoutAddressModal
                    open={addressModalOpen}
                    onOpenChange={setAddressModalOpen}
                    addresses={savedAddresses}
                    selectedAddressId={selectedAddressId}
                    onSelect={(addr) => {
                        selectSavedAddress(addr);
                        setAddressModalOpen(false);
                    }}
                    onCreated={(created) => {
                        setSavedAddresses((prev) => [created, ...prev]);
                    }}
                />
            </div>
        </AppLayout>
    );
}
