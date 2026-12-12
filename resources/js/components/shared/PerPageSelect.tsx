import React from 'react';
import { router } from '@inertiajs/react';

interface PerPageSelectProps {
    value?: number | string | null;
    defaultValue?: number;
    onChange?: ((value: string) => void) | null;
    options?: number[];
    className?: string;
}

export function PerPageSelect({
    value = null,
    defaultValue = 10,
    onChange = null,
    options = [10, 25, 50, 100],
    className = '',
}: PerPageSelectProps) {
    let currentValue: string | number = value ?? '';

    if (!currentValue && typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const p = params.get('per_page');
        if (p) {
            currentValue = p;
        }
    }

    if (!currentValue) {
        currentValue = defaultValue;
    }

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedVal = e.target.value;
        if (onChange) {
            onChange(selectedVal);
        } else if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('per_page', selectedVal);
            url.searchParams.set('page', '1');
            router.get(url.pathname + url.search, {}, { preserveState: true, replace: true });
        }
    };

    return (
        <select
            value={currentValue}
            onChange={handleChange}
            className={`h-10 shrink-0 cursor-pointer rounded-lg border border-input bg-card px-2.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-slate-300 focus:border-primary focus:outline-none sm:px-3 sm:text-sm ${className}`}
            title="Entries per page"
            aria-label="Entries per page"
        >
            {options.map((opt) => (
                <option key={opt} value={opt}>
                    {opt}
                </option>
            ))}
        </select>
    );
}
