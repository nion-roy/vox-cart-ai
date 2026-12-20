import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface CustomerStatCardProps {
    label: string;
    value: string | number;
    icon: LucideIcon;
    iconClassName?: string;
}

export function CustomerStatCard({
    label,
    value,
    icon: Icon,
    iconClassName = 'bg-primary/10 text-primary',
}: CustomerStatCardProps) {
    return (
        <div className="rounded-2xl border border-border bg-card p-3.5 shadow-2xs transition-colors hover:border-primary/30 sm:p-4">
            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">{label}</span>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:h-8 sm:w-8 ${iconClassName}`}>
                    <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
            </div>
            <p className="mt-2 truncate text-lg font-bold text-foreground sm:text-2xl">{value}</p>
        </div>
    );
}
