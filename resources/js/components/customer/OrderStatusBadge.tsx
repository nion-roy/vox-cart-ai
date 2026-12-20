import React from 'react';
import { Clock, CheckCircle2, Package, Truck, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface OrderStatusBadgeProps {
    status: string;
}

const STATUS_CONFIG: Record<
    string,
    {
        variant: 'default' | 'secondary' | 'destructive' | 'success' | 'outline';
        icon: React.ComponentType<{ className?: string }>;
    }
> = {
    pending: { variant: 'secondary', icon: Clock },
    confirmed: { variant: 'default', icon: CheckCircle2 },
    processing: { variant: 'default', icon: Package },
    shipped: { variant: 'default', icon: Truck },
    delivered: { variant: 'success', icon: CheckCircle2 },
    cancelled: { variant: 'destructive', icon: XCircle },
};

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
    const config = STATUS_CONFIG[status] ?? { variant: 'secondary' as const, icon: Clock };
    const Icon = config.icon;

    return (
        <Badge variant={config.variant} className="gap-1 capitalize">
            <Icon className="h-3 w-3" />
            {status}
        </Badge>
    );
}
