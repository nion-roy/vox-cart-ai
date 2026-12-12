import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    leftIcon?: LucideIcon;
    error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, leftIcon: LeftIcon, error, ...props }, ref) => {
        return (
            <div className="w-full">
                <div className="relative">
                    {LeftIcon && (
                        <LeftIcon className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    )}
                    <textarea
                        className={cn(
                            'flex min-h-[88px] w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                            LeftIcon && 'pl-9',
                            error && 'border-destructive',
                            className
                        )}
                        ref={ref}
                        {...props}
                    />
                </div>
                {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
            </div>
        );
    }
);
Textarea.displayName = 'Textarea';
