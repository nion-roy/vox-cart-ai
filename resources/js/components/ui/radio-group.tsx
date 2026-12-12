import * as React from 'react';
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const RadioGroup = React.forwardRef<
    React.ComponentRef<typeof RadioGroupPrimitive.Root>,
    React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
    <RadioGroupPrimitive.Root className={cn('grid gap-3', className)} {...props} ref={ref} />
));
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

export const RadioGroupItem = React.forwardRef<
    React.ComponentRef<typeof RadioGroupPrimitive.Item>,
    React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => (
    <RadioGroupPrimitive.Item
        ref={ref}
        className={cn(
            'aspect-square h-4 w-4 cursor-pointer rounded-full border border-primary text-primary shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
            className
        )}
        {...props}
    >
        <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
            <span className="h-2 w-2 rounded-full bg-primary" />
        </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
));
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

interface RadioCardOptionProps {
    value: string;
    selected: boolean;
    label: string;
    description?: string;
    rightText?: string;
    icon?: LucideIcon;
}

export function RadioCardOption({
    value,
    selected,
    label,
    description,
    rightText,
    icon: Icon,
}: RadioCardOptionProps) {
    return (
        <label
            className={cn(
                'flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-sm transition-all',
                selected ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:border-primary/40'
            )}
        >
            <div className="flex items-start gap-3">
                <RadioGroupItem value={value} className="mt-0.5" />
                <div>
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        {Icon && <Icon className="h-4 w-4 text-primary" />}
                        <span>{label}</span>
                    </div>
                    {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
                </div>
            </div>
            {rightText && <span className="shrink-0 font-bold text-foreground">{rightText}</span>}
        </label>
    );
}
