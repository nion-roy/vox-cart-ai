import React, { useMemo, useState } from 'react';
import axios from 'axios';
import { router, usePage } from '@inertiajs/react';
import { MapPin, User, Phone, Mail, Home, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/shared/ToastProvider';
import bdLocations from '@/data/bdLocations.json';
import type { PageProps, UserAddress } from '@/types';

interface AddressFormCardProps {
    hasAddresses: boolean;
    embedded?: boolean;
    onSaved?: (address: UserAddress) => void;
}

export function AddressFormCard({ hasAddresses, embedded = false, onSaved }: AddressFormCardProps) {
    const { toast } = useToast();
    const authUser = usePage<PageProps>().props?.auth?.user;
    const defaultDivision = bdLocations.divisions[0];
    const defaultDistrict = defaultDivision.districts[0];
    const defaultThana = defaultDistrict.thanas[0] ?? '';

    const [recipientName, setRecipientName] = useState(authUser?.name ?? '');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState(authUser?.email ?? '');
    const [addressLine1, setAddressLine1] = useState('');
    const [division, setDivision] = useState(defaultDivision.name);
    const [district, setDistrict] = useState(defaultDistrict.name);
    const [thana, setThana] = useState(defaultThana);
    const [saving, setSaving] = useState(false);

    const selectedDivisionObj = useMemo(
        () => bdLocations.divisions.find((d) => d.name === division) ?? defaultDivision,
        [division, defaultDivision]
    );
    const availableDistricts = selectedDivisionObj.districts;
    const selectedDistrictObj = useMemo(
        () => availableDistricts.find((d) => d.name === district) ?? availableDistricts[0],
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

    const handleDivisionChange = (nextDivision: string) => {
        setDivision(nextDivision);
        const divObj = bdLocations.divisions.find((d) => d.name === nextDivision) ?? defaultDivision;
        const firstDist = divObj.districts[0];
        setDistrict(firstDist?.name ?? '');
        setThana(firstDist?.thanas[0] ?? '');
    };

    const handleDistrictChange = (nextDistrict: string) => {
        setDistrict(nextDistrict);
        const distObj = availableDistricts.find((d) => d.name === nextDistrict);
        setThana(distObj?.thanas[0] ?? '');
    };

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setSaving(true);
        try {
            const res = await axios.post<{ data?: UserAddress }>('/account/addresses', {
                label: 'Home',
                recipient_name: recipientName,
                phone,
                address_line_1: addressLine1,
                area: division,
                district: thana,
                city: district,
                country: 'Bangladesh',
                is_default_shipping: !hasAddresses,
            });
            setAddressLine1('');
            toast('Address saved', 'Your delivery address has been added.', 'success');
            if (onSaved && res.data?.data) {
                onSaved(res.data.data);
            } else {
                router.reload();
            }
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.message ?? 'Could not save address. Please check your details.'
                : 'Could not save address. Please check your details.';
            toast('Error', msg, 'error');
        } finally {
            setSaving(false);
        }
    };

    const formContent = (
        <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="addr-name">
                        Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="addr-name"
                        leftIcon={User}
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="Full name"
                        required
                    />
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="addr-phone">
                        Mobile Number <span className="text-destructive">*</span>
                    </Label>
                    <Input
                        id="addr-phone"
                        leftIcon={Phone}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        required
                    />
                </div>
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="addr-email">Email Address (Optional)</Label>
                <Input
                    id="addr-email"
                    type="email"
                    leftIcon={Mail}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                />
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="addr-line">
                    Street / House / Road <span className="text-destructive">*</span>
                </Label>
                <Input
                    id="addr-line"
                    leftIcon={Home}
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="House 12, Road 4, Block B"
                    required
                />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                    <Label>
                        Division <span className="text-destructive">*</span>
                    </Label>
                    <SearchableSelect
                        leftIcon={MapPin}
                        value={division}
                        onChange={handleDivisionChange}
                        options={divisionOptions}
                        placeholder="Select division"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>
                        District (Jela) <span className="text-destructive">*</span>
                    </Label>
                    <SearchableSelect
                        leftIcon={MapPin}
                        value={district}
                        onChange={handleDistrictChange}
                        options={districtOptions}
                        placeholder="Select district"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label>
                        Thana / Upazila <span className="text-destructive">*</span>
                    </Label>
                    <SearchableSelect
                        leftIcon={MapPin}
                        value={thana}
                        onChange={setThana}
                        options={thanaOptions}
                        placeholder="Select thana"
                    />
                </div>
            </div>

            <Button type="submit" disabled={saving} loading={saving} className="w-full gap-1.5">
                {!saving && <Save className="h-4 w-4" />}
                {saving ? 'Saving...' : 'Save Address'}
            </Button>
        </form>
    );

    if (embedded) {
        return formContent;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <MapPin className="h-4 w-4 text-primary" />
                    Delivery Details
                </CardTitle>
            </CardHeader>
            <CardContent>{formContent}</CardContent>
        </Card>
    );
}
