import * as React from 'react';
import * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {
    label?: string;
    description?: string;
}

export const Checkbox = React.forwardRef<
    React.ComponentRef<typeof CheckboxPrimitive.Root>,
    CheckboxProps
>(({ className, label, description, id, ...props }, ref) => {
    const generatedId = React.useId();
    const controlId = id ?? generatedId;

    return (
        <div className="flex items-start gap-2.5">
            <CheckboxPrimitive.Root
                id={controlId}
                ref={ref}
                className={cn(
                    'peer mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-sm border border-primary shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
                    className
                )}
                {...props}
            >
                <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
                    <Check className="h-3.5 w-3.5" />
                </CheckboxPrimitive.Indicator>
            </CheckboxPrimitive.Root>
            {(label || description) && (
                <label htmlFor={controlId} className="cursor-pointer text-sm leading-tight">
                    {label && <span className="font-medium text-foreground">{label}</span>}
                    {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
                </label>
            )}
        </div>
    );
});
Checkbox.displayName = CheckboxPrimitive.Root.displayName;
