import React, { useState } from 'react';
import axios from 'axios';
import { router } from '@inertiajs/react';
import { MapPin } from 'lucide-react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { AddressCard } from '@/components/customer/AddressCard';
import { AddressFormCard } from '@/components/customer/AddressFormCard';
import { EmptyState } from '@/components/shared/EmptyState';
import { useToast } from '@/components/shared/ToastProvider';
import type { UserAddress } from '@/types';

export default function Addresses({ addresses }: { addresses: UserAddress[] }) {
    const { toast } = useToast();
    const [busyId, setBusyId] = useState<number | null>(null);

    const handleSetDefault = async (id: number) => {
        setBusyId(id);
        try {
            await axios.put(`/account/addresses/${id}`, { is_default_shipping: true });
            toast('Default updated', 'Default shipping address updated.', 'success');
            router.reload();
        } catch {
            toast('Error', 'Could not update default address.', 'error');
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (id: number) => {
        setBusyId(id);
        try {
            await axios.delete(`/account/addresses/${id}`);
            toast('Deleted', 'Address removed.', 'info');
            router.reload();
        } catch {
            toast('Error', 'Could not remove address.', 'error');
        } finally {
            setBusyId(null);
        }
    };

    return (
        <CustomerLayout title="Saved Addresses">
            <div className="space-y-6">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <MapPin className="h-5 w-5" />
                    </span>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Saved Addresses</h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                            Manage your delivery addresses for faster checkout and Voice AI orders.
                        </p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="order-2 lg:order-1 lg:col-span-7">
                        <AddressFormCard hasAddresses={addresses.length > 0} />
                    </div>

                    <div className="order-1 space-y-3 lg:order-2 lg:col-span-5">
                        {addresses.length === 0 ? (
                            <EmptyState
                                icon={MapPin}
                                title="No saved addresses yet"
                                description="Add your home or office address on the left for one-tap checkout."
                            />
                        ) : (
                            addresses.map((addr) => (
                                <AddressCard
                                    key={addr.id}
                                    address={addr}
                                    busy={busyId === addr.id}
                                    onSetDefault={handleSetDefault}
                                    onDelete={handleDelete}
                                />
                            ))
                        )}
                    </div>
                </div>
            </div>
        </CustomerLayout>
    );
}
