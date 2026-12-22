import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, MapPin, Phone, Printer, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { checkoutApi } from '@/services/checkoutApi';
import { extractApiError } from '@/services/apiClient';

export interface LandingPackageItem {
    id: string;
    badge?: string;
    title: string;
    accord?: string;
    subtitle?: string;
    price: number;
    oldPrice?: number;
    imageUrl?: string;
    freeDelivery?: boolean;
}

export interface LandingDeliveryZone {
    label: string;
    charge: number;
    days: number;
}

interface LandingOrderWidgetProps {
    heading: string;
    subheading: string;
    packages: LandingPackageItem[];
    deliveryZones: LandingDeliveryZone[];
    submitLabel: string;
    accentColor?: string;
    primaryColor?: string;
    isPreview?: boolean;
}

export function LandingOrderWidget({
    heading,
    subheading,
    packages,
    deliveryZones,
    submitLabel,
    accentColor = '#d4af37',
    primaryColor = '#1a1a2e',
    isPreview = false,
}: LandingOrderWidgetProps) {
    const safePackages = packages.length > 0 ? packages : [];
    const safeZones = deliveryZones.length > 0 ? deliveryZones : [{ label: 'ঢাকার ভেতরে', charge: 70, days: 2 }];

    const [selectedPackIdx, setSelectedPackIdx] = useState(0);
    const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submittedOrder, setSubmittedOrder] = useState<{
        ref: string;
        packageTitle: string;
        total: number;
        deliveryLabel: string;
    } | null>(null);

    const activePack = safePackages[selectedPackIdx] ?? safePackages[0];
    const activeZone = safeZones[selectedZoneIdx] ?? safeZones[0];

    const deliveryCharge = activePack?.freeDelivery ? 0 : Number(activeZone?.charge ?? 0);
    const grandTotal = Number(activePack?.price ?? 0) + deliveryCharge;

    const estimateDateLabel = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + Number(activeZone?.days ?? 3));
        return d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long' });
    }, [activeZone?.days]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isPreview) return;
        if (!name.trim() || !phone.trim() || !address.trim()) return;

        setSubmitting(true);
        setError(null);
        try {
            await checkoutApi.captureLead({
                customer_name: name.trim(),
                customer_phone: phone.trim(),
                address_line_1: `${address.trim()} | Package: ${activePack?.title ?? ''} (৳${grandTotal})`,
                city: activeZone?.label ?? 'Dhaka',
            });
            setSubmittedOrder({
                ref: `LP-${Math.floor(100000 + Math.random() * 900000)}`,
                packageTitle: activePack?.title ?? 'Order Package',
                total: grandTotal,
                deliveryLabel: activeZone?.label ?? '',
            });
        } catch (err: unknown) {
            setError(extractApiError(err, 'Could not submit order. Please try again.'));
        } finally {
            setSubmitting(false);
        }
    };

    if (submittedOrder) {
        return (
            <section
                id="lp-checkout-section"
                style={{ borderColor: accentColor }}
                className="rounded-2xl border-2 bg-white p-5 text-center shadow-sm"
            >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-base font-extrabold text-slate-900">
                    ধন্যবাদ! আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                    অর্ডার রেফারেন্স: <span className="font-mono font-bold text-rose-700">#{submittedOrder.ref}</span>
                </p>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs text-slate-700 space-y-1">
                    <p><strong>প্যাকেজ:</strong> {submittedOrder.packageTitle}</p>
                    <p><strong>এরিয়া:</strong> {submittedOrder.deliveryLabel}</p>
                    <p><strong>সর্বমোট প্রদেয়:</strong> <span className="font-mono font-bold">৳{submittedOrder.total.toLocaleString()}</span> (COD)</p>
                </div>
                <div className="mt-4 flex gap-2">
                    <Button type="button" variant="outline" className="flex-1" onClick={() => window.print()}>
                        <Printer className="h-4 w-4" />
                        Print
                    </Button>
                    <Button type="button" className="flex-1" onClick={() => setSubmittedOrder(null)}>
                        নতুন অর্ডার করুন
                    </Button>
                </div>
            </section>
        );
    }

    return (
        <section
            id="lp-checkout-section"
            style={{ borderColor: primaryColor }}
            className="rounded-xl border-2 bg-white p-4 text-slate-900 shadow-sm sm:p-5"
        >
            <div className="border-b-2 border-dashed border-amber-200 pb-3 text-center">
                <h3 style={{ color: primaryColor }} className="text-lg font-extrabold">
                    {heading}
                </h3>
                {subheading && <p className="mt-0.5 text-xs text-slate-500">{subheading}</p>}
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                {safePackages.length > 0 && (
                    <div className="space-y-2">
                        <Label className="text-xs font-bold text-slate-800">প্যাকেজ নির্বাচন করুন *</Label>
                        <div className="mt-2 grid grid-cols-1 gap-3 @min-[580px]:grid-cols-2">
                            {safePackages.map((pack, idx) => {
                                const active = idx === selectedPackIdx;
                                return (
                                    <button
                                        key={pack.id || idx}
                                        type="button"
                                        onClick={() => setSelectedPackIdx(idx)}
                                        style={active ? { borderColor: accentColor, backgroundColor: '#fffcf2' } : undefined}
                                        className={`relative flex w-full cursor-pointer items-center gap-3 rounded-xl border-2 p-2.5 text-left transition-all ${
                                            active ? 'shadow-xs' : 'border-slate-200 bg-white hover:border-amber-200'
                                        }`}
                                    >
                                        {pack.badge && (
                                            <span className="absolute -top-2.5 right-2 rounded-full bg-rose-700 px-2 py-0.5 text-[10px] font-bold text-white">
                                                {pack.badge}
                                            </span>
                                        )}
                                        {pack.imageUrl && (
                                            <img
                                                src={pack.imageUrl}
                                                alt={pack.title}
                                                className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                                                {pack.title}
                                            </p>
                                            {pack.accord && (
                                                <p className="truncate text-[11px] font-medium text-amber-800">
                                                    {pack.accord}
                                                </p>
                                            )}
                                            {pack.subtitle && (
                                                <p className="truncate text-[11px] text-slate-500">{pack.subtitle}</p>
                                            )}
                                            <div className="mt-1 flex items-baseline gap-2">
                                                <span className="font-mono text-sm font-extrabold text-slate-900">
                                                    ৳{Number(pack.price).toLocaleString()}
                                                </span>
                                                {pack.oldPrice && (
                                                    <span className="font-mono text-xs text-slate-400 line-through">
                                                        ৳{Number(pack.oldPrice).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-800">আপনার সম্পূর্ণ নাম *</Label>
                    <Input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="সম্পূর্ণ নাম লিখুন"
                        leftIcon={User}
                        required={!isPreview}
                    />
                </div>

                <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-800">মোবাইল নম্বর *</Label>
                    <Input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="১১ ডিজিটের মোবাইল নম্বর"
                        leftIcon={Phone}
                        required={!isPreview}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-800">ডেলিভারি এরিয়া নির্বাচন করুন *</Label>
                    <div className="grid grid-cols-3 gap-1.5">
                        {safeZones.map((zone, idx) => {
                            const active = idx === selectedZoneIdx;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setSelectedZoneIdx(idx)}
                                    style={active ? { backgroundColor: primaryColor, borderColor: primaryColor } : undefined}
                                    className={`cursor-pointer rounded-lg border px-2 py-2 text-center text-[11px] font-bold transition-colors ${
                                        active ? 'text-white' : 'border-slate-200 bg-slate-50 text-slate-700'
                                    }`}
                                >
                                    {zone.label} (৳{zone.charge})
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-800">সম্পূর্ণ ডেলিভারি ঠিকানা *</Label>
                    <Input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="বাসা নম্বর, রোড, এলাকা, জেলা"
                        leftIcon={MapPin}
                        required={!isPreview}
                    />
                </div>

                <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-xs">
                    <div className="flex justify-between">
                        <span className="text-slate-600">পণ্য মূল্য:</span>
                        <span className="font-mono font-bold">৳{Number(activePack?.price ?? 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-600">ডেলিভারি চার্জ:</span>
                        <span className="font-mono font-bold text-amber-700">
                            {deliveryCharge === 0 ? 'ফ্রি (০ টাকা)' : `৳${deliveryCharge}`}
                        </span>
                    </div>
                    <p className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-slate-700">
                        📅 সম্ভাব্য ডেলিভারি: <strong className="underline">{estimateDateLabel}</strong> এর মধ্যে পাবেন
                    </p>
                    <div className="flex justify-between border-t border-amber-200 pt-2 text-sm font-extrabold">
                        <span>সর্বমোট প্রদেয়:</span>
                        <span className="font-mono text-rose-700">৳{grandTotal.toLocaleString()}/-</span>
                    </div>
                </div>

                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

                <button
                    type="submit"
                    disabled={submitting}
                    style={{
                        background: 'linear-gradient(180deg, #e53935 0%, #b71c1c 100%)',
                    }}
                    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl px-4 py-3.5 text-white shadow-md transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                    <span className="text-sm font-extrabold">{submitting ? 'অর্ডার পাঠানো হচ্ছে...' : submitLabel}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[11px] opacity-90">
                        <Lock className="h-3 w-3" />
                        অগ্রিম কোনো টাকা দিতে হবে না
                    </span>
                </button>
            </form>
        </section>
    );
}
