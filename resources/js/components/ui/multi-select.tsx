import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MultiSelectOption {
    value: string;
    label: string;
}

interface MultiSelectProps {
    options: MultiSelectOption[];
    values: string[];
    onChange: (values: string[]) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    disabled?: boolean;
    className?: string;
}

export function MultiSelect({
    options,
    values,
    onChange,
    placeholder = 'Select values...',
    searchPlaceholder = 'Search...',
    disabled = false,
    className,
}: MultiSelectProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [coords, setCoords] = useState<{ top: number; left: number; width: number; openUpward: boolean }>({
        top: 0,
        left: 0,
        width: 0,
        openUpward: false,
    });
    const containerRef = useRef<HTMLDivElement | null>(null);
    const dropdownRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);

    const updatePosition = useCallback(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const openUpward = spaceBelow < 240 && rect.top > 240;
        setCoords({
            top: openUpward ? rect.top - 6 : rect.bottom + 6,
            left: rect.left,
            width: Math.max(rect.width, 200),
            openUpward,
        });
    }, []);

    const filteredOptions = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter(
            (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
        );
    }, [options, query]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            if (
                containerRef.current &&
                !containerRef.current.contains(target) &&
                (!dropdownRef.current || !dropdownRef.current.contains(target))
            ) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (open) {
            setQuery('');
            updatePosition();
            setTimeout(() => searchInputRef.current?.focus(), 20);
            window.addEventListener('scroll', updatePosition, true);
            window.addEventListener('resize', updatePosition);
            return () => {
                window.removeEventListener('scroll', updatePosition, true);
                window.removeEventListener('resize', updatePosition);
            };
        }
    }, [open, updatePosition]);

    const toggleValue = (val: string) => {
        if (values.includes(val)) {
            onChange(values.filter((v) => v !== val));
        } else {
            onChange([...values, val]);
        }
    };

    const removeValue = (e: React.MouseEvent, val: string) => {
        e.stopPropagation();
        onChange(values.filter((v) => v !== val));
    };

    return (
        <div ref={containerRef} className={cn('relative w-full', className)}>
            <div
                role="button"
                tabIndex={disabled ? -1 : 0}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                onKeyDown={(e) => {
                    if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        setOpen((prev) => !prev);
                    }
                }}
                className={cn(
                    'flex min-h-10 w-full cursor-pointer flex-wrap items-center justify-between gap-1.5 rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm transition-colors',
                    open && 'border-primary ring-1 ring-primary/20',
                    disabled && 'cursor-not-allowed opacity-50'
                )}
            >
                <div className="flex flex-1 flex-wrap items-center gap-1.5">
                    {values.length === 0 ? (
                        <span className="px-0.5 text-muted-foreground">{placeholder}</span>
                    ) : (
                        values.map((val) => (
                            <span
                                key={val}
                                className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground"
                            >
                                {val}
                                <button
                                    type="button"
                                    onClick={(e) => removeValue(e, val)}
                                    className="rounded-full p-0.5 hover:bg-black/15"
                                    aria-label={`Remove ${val}`}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        ))
                    )}
                </div>
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            </div>

            {open &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        style={{
                            position: 'fixed',
                            top: coords.openUpward ? undefined : coords.top,
                            bottom: coords.openUpward ? window.innerHeight - coords.top : undefined,
                            left: coords.left,
                            width: coords.width,
                            zIndex: 9999,
                        }}
                        className="overflow-hidden rounded-xl border border-border bg-card shadow-lg"
                    >
                        <div className="flex items-center gap-2 border-b border-border px-2.5 py-2">
                            <Search className="h-3.5 w-3.5 text-muted-foreground" />
                            <input
                                ref={searchInputRef}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                className="w-full bg-transparent text-xs focus:outline-none"
                            />
                        </div>
                        <div className="max-h-52 overflow-y-auto p-1">
                            {filteredOptions.length === 0 ? (
                                <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                                    No matching values
                                </div>
                            ) : (
                                filteredOptions.map((opt) => {
                                    const selected = values.includes(opt.value);
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => toggleValue(opt.value)}
                                            className={cn(
                                                'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-slate-100',
                                                selected && 'bg-primary/10 font-semibold text-primary'
                                            )}
                                        >
                                            <span>{opt.label}</span>
                                            {selected && <Check className="h-3.5 w-3.5" />}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
