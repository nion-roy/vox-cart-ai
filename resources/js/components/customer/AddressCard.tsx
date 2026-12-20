import React from 'react';
import { Home, Briefcase, CheckCircle2, Trash2, User, MapPin, Phone, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { UserAddress } from '@/types';

interface AddressCardProps {
    address: UserAddress;
    busy: boolean;
    onSetDefault: (id: number) => void;
    onDelete: (id: number) => void;
}

export function AddressCard({ address, busy, onSetDefault, onDelete }: AddressCardProps) {
    const isOffice = address.label?.toLowerCase().includes('office');
    const Icon = isOffice ? Briefcase : Home;

    return (
        <div
            className={`rounded-2xl border bg-card p-4 shadow-2xs transition-colors ${
                address.is_default_shipping ? 'border-primary/40 ring-1 ring-primary/10' : 'border-border'
            }`}
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-semibold text-foreground">{address.label}</span>
                    {address.is_default_shipping && (
                        <Badge variant="success" className="gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            Default
                        </Badge>
                    )}
                </div>
                <div className="flex items-center gap-1.5">
                    {!address.is_default_shipping && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => onSetDefault(address.id)}
                            className="gap-1"
                        >
                            <Star className="h-3.5 w-3.5" />
                            Set Default
                        </Button>
                    )}
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={busy}
                        onClick={() => onDelete(address.id)}
                        aria-label="Delete address"
                        className="text-muted-foreground hover:text-destructive"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            </div>
            <div className="mt-3 space-y-1 pl-0 text-sm sm:pl-10">
                <p className="flex items-center gap-1.5 font-medium text-foreground">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    {address.recipient_name}
                </p>
                <p className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    {[address.address_line_1, address.district, address.city, address.area].filter(Boolean).join(', ')}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                    {address.phone}
                </p>
            </div>
        </div>
    );
}
