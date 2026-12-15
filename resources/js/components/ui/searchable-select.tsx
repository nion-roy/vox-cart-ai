import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectOption {
    value: string;
    label: string;
    description?: string;
}

interface SearchableSelectProps {
    options: SelectOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    leftIcon?: LucideIcon;
    disabled?: boolean;
    allowClear?: boolean;
    className?: string;
    id?: string;
}

export function SearchableSelect({
    options,
    value,
    onChange,
    placeholder = 'Select an option...',
    searchPlaceholder = 'Search...',
    emptyText = 'No matching options',
    leftIcon: LeftIcon,
    disabled = false,
    allowClear = false,
    className,
    id,
}: SearchableSelectProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [isInsideDialog, setIsInsideDialog] = useState(false);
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
            width: Math.max(rect.width, 180),
            openUpward,
        });
    }, []);

    const selectedOption = useMemo(
        () => options.find((opt) => opt.value === value) ?? null,
        [options, value]
    );

    const filteredOptions = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q) ||
                opt.value.toLowerCase().includes(q) ||
                (opt.description?.toLowerCase().includes(q) ?? false)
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
            setIsInsideDialog(Boolean(containerRef.current?.closest('[role="dialog"]')));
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

    const dropdownContent = (
        <div
            ref={dropdownRef}
            data-searchable-select-dropdown="true"
            style={
                isInsideDialog
                    ? undefined
                    : {
                          position: 'fixed',
                          top: coords.top,
                          left: coords.left,
                          width: coords.width,
                          transform: coords.openUpward ? 'translateY(-100%)' : undefined,
                          zIndex: 9999,
                      }
            }
            className={cn(
                'pointer-events-auto overflow-hidden rounded-xl border border-border bg-card shadow-xl',
                isInsideDialog &&
                    (coords.openUpward
                        ? 'absolute bottom-full left-0 z-50 mb-1.5 w-full min-w-[180px]'
                        : 'absolute left-0 top-full z-50 mt-1.5 w-full min-w-[180px]')
            )}
        >
            <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-xs"
                />
            </div>
            <div className="max-h-56 overflow-y-auto p-1">
                {filteredOptions.length === 0 ? (
                    <p className="px-3 py-4 text-center text-xs text-muted-foreground">{emptyText}</p>
                ) : (
                    filteredOptions.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                    onChange(opt.value);
                                    setOpen(false);
                                }}
                                className={cn(
                                    'flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent',
                                    isSelected && 'bg-primary/5 font-medium text-primary'
                                )}
                            >
                                <div className="min-w-0">
                                    <p className="truncate">{opt.label}</p>
                                    {opt.description && (
                                        <p className="truncate text-[11px] text-muted-foreground">
                                            {opt.description}
                                        </p>
                                    )}
                                </div>
                                {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );

    return (
        <div ref={containerRef} className={cn('relative w-full', className)}>
            <button
                id={id}
                type="button"
                disabled={disabled}
                onClick={() => setOpen((prev) => !prev)}
                className={cn(
                    'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                    open && 'border-primary',
                    LeftIcon && 'pl-9'
                )}
            >
                {LeftIcon && (
                    <LeftIcon className="pointer-events-none absolute left-3 h-4 w-4 text-muted-foreground" />
                )}
                <span className={cn('truncate', !selectedOption && 'text-muted-foreground')}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
                    {allowClear && value && (
                        <X
                            className="h-3.5 w-3.5 hover:text-foreground"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                                setOpen(false);
                            }}
                        />
                    )}
                    <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
                </span>
            </button>

            {open &&
                (isInsideDialog
                    ? dropdownContent
                    : typeof document !== 'undefined' && createPortal(dropdownContent, document.body))}
        </div>
    );
}
