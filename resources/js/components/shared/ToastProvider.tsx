import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
    id: string;
    title: string;
    description?: string;
    variant: ToastVariant;
}

interface ToastContextValue {
    toast: (title: string, description?: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [items, setItems] = useState<ToastItem[]>([]);

    const dismiss = useCallback((id: string) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const toast = useCallback(
        (title: string, description?: string, variant: ToastVariant = 'info') => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            setItems((prev) => [...prev, { id, title, description, variant }]);
            setTimeout(() => dismiss(id), 2000);
        },
        [dismiss]
    );

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <div
                aria-live="polite"
                className="pointer-events-none fixed top-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
            >
                {items.map((item) => (
                    <div
                        key={item.id}
                        className={cn(
                            'pointer-events-auto flex items-start gap-3 rounded-xl border bg-card p-4 shadow-lg transition-all',
                            item.variant === 'success' && 'border-emerald-200',
                            item.variant === 'error' && 'border-red-200',
                            item.variant === 'info' && 'border-border'
                        )}
                    >
                        {item.variant === 'success' && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />}
                        {item.variant === 'error' && <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />}
                        {item.variant === 'info' && <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />}
                        <div className="flex-1 text-sm">
                            <p className="font-semibold text-foreground">{item.title}</p>
                            {item.description && <p className="mt-0.5 text-muted-foreground">{item.description}</p>}
                        </div>
                        <button
                            type="button"
                            onClick={() => dismiss(item.id)}
                            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
                            aria-label="Dismiss notification"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return ctx;
}
