import React from 'react';
import { Clock, CheckCircle2, Package, Truck, PackageCheck, XCircle } from 'lucide-react';

const STEPS = [
    { key: 'pending', label: 'Pending', icon: Clock },
    { key: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
    { key: 'processing', label: 'Processing', icon: Package },
    { key: 'shipped', label: 'Shipped', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: PackageCheck },
] as const;

export function OrderProgressTracker({ status }: { status: string }) {
    if (status === 'cancelled') {
        return (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
                <XCircle className="h-4 w-4 shrink-0" />
                This order has been cancelled.
            </div>
        );
    }

    const currentStepIdx = Math.max(0, STEPS.findIndex((s) => s.key === status));
    const progressPercent = (currentStepIdx / (STEPS.length - 1)) * 100;

    return (
        <div className="relative mt-6">
            {/* Desktop horizontal connecting track */}
            <div className="pointer-events-none absolute left-[10%] right-[10%] top-[18px] hidden h-0.5 bg-border sm:block">
                <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                />
            </div>

            <div className="flex flex-col gap-3 sm:grid sm:grid-cols-5 sm:gap-2">
                {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const completed = currentStepIdx >= idx;
                    const isCurrent = currentStepIdx === idx;

                    return (
                        <div
                            key={step.key}
                            className="relative z-10 flex flex-row items-center gap-3 sm:flex-col sm:gap-0 sm:text-center"
                        >
                            <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                                    completed
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'border-border bg-card text-muted-foreground'
                                } ${isCurrent ? 'ring-4 ring-primary/15' : ''}`}
                            >
                                <Icon className="h-4 w-4" />
                            </div>
                            <span
                                className={`text-xs font-semibold sm:mt-2 sm:text-[11px] ${
                                    completed ? 'text-foreground' : 'text-muted-foreground'
                                }`}
                            >
                                {step.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
