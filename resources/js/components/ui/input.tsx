import * as React from 'react';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    leftIcon?: LucideIcon;
    rightIcon?: LucideIcon;
    error?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type = 'text', leftIcon: LeftIcon, rightIcon: RightIcon, error, ...props }, ref) => {
        const [showPassword, setShowPassword] = React.useState(false);
        const isPassword = type === 'password';
        const effectiveType = isPassword && showPassword ? 'text' : type;

        return (
            <div className="w-full">
                <div className="relative flex items-center">
                    {LeftIcon && (
                        <LeftIcon className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
                    )}
                    <input
                        type={effectiveType}
                        className={cn(
                            'flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                            LeftIcon && 'pl-9',
                            (RightIcon || isPassword) && 'pr-9',
                            error && 'border-destructive',
                            className
                        )}
                        ref={ref}
                        {...props}
                    />
                    {isPassword ? (
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 cursor-pointer text-muted-foreground hover:text-foreground"
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            tabIndex={-1}
                        >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    ) : (
                        RightIcon && (
                            <RightIcon className="pointer-events-none absolute right-3 h-4 w-4 text-muted-foreground" />
                        )
                    )}
                </div>
                {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
            </div>
        );
    }
);
Input.displayName = 'Input';
