import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatPrice(amount: number | string, symbol = '৳'): string {
    const numeric = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (Number.isNaN(numeric)) {
        return `${symbol}0.00`;
    }

    return `${symbol}${numeric.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    })}`;
}
