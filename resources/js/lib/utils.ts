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

export function formatVariantLabel(
    variantName?: string | null,
    variantAttributes?: Record<string, string> | null
): string | null {
    if (variantAttributes && typeof variantAttributes === 'object') {
        const entries = Object.entries(variantAttributes).filter(
            ([key, val]) => Boolean(key) && Boolean(val)
        );
        if (entries.length > 0) {
            return entries.map(([key, val]) => `${key}: ${val}`).join(' · ');
        }
    }

    return variantName || null;
}

export function sanitizeHtml(html: string): string {
    return html
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
        .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
        .replace(/javascript:/gi, '');
}
