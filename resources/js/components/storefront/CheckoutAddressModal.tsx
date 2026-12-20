import React, { useState } from 'react';
import { CheckCircle2, MapPin, Plus, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AddressFormCard } from '@/components/customer/AddressFormCard';
import { BaseModal } from '@/components/shared/BaseModal';
import type { UserAddress } from '@/types';

interface CheckoutAddressModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    addresses: UserAddress[];
    selectedAddressId: number | null;
    onSelect: (address: UserAddress) => void;
    onCreated: (address: UserAddress) => void;
}

export function CheckoutAddressModal({
    open,
    onOpenChange,
    addresses,
    selectedAddressId,
    onSelect,
    onCreated,
}: CheckoutAddressModalProps) {
    const [showNewForm, setShowNewForm] = useState(false);

    const handleOpenChange = (nextOpen: boolean) => {
        if (!nextOpen) {
            setShowNewForm(false);
        }
        onOpenChange(nextOpen);
    };

    return (
        <BaseModal
            open={open}
            onOpenChange={handleOpenChange}
            maxWidthClass="max-w-2xl"
            title={
                <span className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-primary" />
                    {showNewForm ? 'Add New Delivery Address' : 'Select Delivery Address'}
                </span>
            }
            headerActions={
                showNewForm ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setShowNewForm(false)}
                        className="gap-1.5"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back
                    </Button>
                ) : (
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => setShowNewForm(true)}
                        className="gap-1.5"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Add New
                    </Button>
                )
            }
        >
            {showNewForm ? (
                <AddressFormCard
                    hasAddresses={addresses.length > 0}
                    embedded
                    onSaved={(created) => {
                        onCreated(created);
                        setShowNewForm(false);
                    }}
                />
            ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                    {addresses.map((addr) => {
                        const active = selectedAddressId === addr.id;
                        return (
                            <button
                                key={addr.id}
                                type="button"
                                onClick={() => onSelect(addr)}
                                className={`cursor-pointer rounded-xl border p-3.5 text-left text-xs transition-all ${
                                    active
                                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                        : 'border-border bg-background hover:border-primary/40'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-sm font-semibold text-foreground">
                                        {addr.recipient_name}
                                    </span>
                                    {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                                </div>
                                <p className="mt-1 text-muted-foreground">
                                    {[addr.address_line_1, addr.district, addr.city, addr.area]
                                        .filter(Boolean)
                                        .join(', ')}
                                </p>
                                <p className="mt-1 font-medium text-muted-foreground">{addr.phone}</p>
                            </button>
                        );
                    })}
                </div>
            )}
        </BaseModal>
    );
}
