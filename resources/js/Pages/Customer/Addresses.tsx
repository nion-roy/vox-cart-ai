import React, { useState } from 'react';
import axios from 'axios';
import { router } from '@inertiajs/react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/shared/ToastProvider';
import type { UserAddress } from '@/types';

export default function Addresses({ addresses }: { addresses: UserAddress[] }) {
    const { toast } = useToast();
    const [label, setLabel] = useState('Home');
    const [recipientName, setRecipientName] = useState('');
    const [phone, setPhone] = useState('');
    const [addressLine1, setAddressLine1] = useState('');
    const [city, setCity] = useState('Dhaka');
    const [saving, setSaving] = useState(false);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await axios.post('/api/v1/addresses', {
                label,
                recipient_name: recipientName,
                phone,
                address_line_1: addressLine1,
                city,
                is_default_shipping: addresses.length === 0,
            });
            toast('Address saved', 'Your delivery address has been added.', 'success');
            router.reload();
        } catch {
            toast('Error', 'Could not save address.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id: number) => {
        await axios.delete(`/api/v1/addresses/${id}`);
        toast('Deleted', 'Address removed.', 'info');
        router.reload();
    };

    return (
        <CustomerLayout title="Saved Addresses">
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Add New Address</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleAdd} className="space-y-3">
                            <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (Home, Office)" required />
                            <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Recipient name" required />
                            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" required />
                            <Input value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} placeholder="Street address" required />
                            <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" required />
                            <Button type="submit" disabled={saving} className="w-full">
                                {saving ? 'Saving...' : 'Save Address'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <div className="space-y-3">
                    {addresses.map((addr) => (
                        <div key={addr.id} className="rounded-2xl border border-border bg-card p-4 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold">{addr.label}</span>
                                <div className="flex items-center gap-2">
                                    {addr.is_default_shipping && <Badge>Default</Badge>}
                                    <Button variant="ghost" size="sm" onClick={() => handleDelete(addr.id)}>
                                        Delete
                                    </Button>
                                </div>
                            </div>
                            <p className="mt-1 font-medium">{addr.recipient_name}</p>
                            <p className="text-muted-foreground">{addr.address_line_1}, {addr.city}</p>
                            <p className="text-xs text-muted-foreground">{addr.phone}</p>
                        </div>
                    ))}
                </div>
            </div>
        </CustomerLayout>
    );
}
