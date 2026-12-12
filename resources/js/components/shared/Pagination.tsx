import React from 'react';
import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface LaravelPaginator<T = unknown> {
    data: T[];
    links?: PaginationLink[];
    from?: number | null;
    to?: number | null;
    total?: number;
    per_page?: number;
    current_page?: number;
    last_page?: number;
}

interface PaginationProps {
    pagination?: LaravelPaginator | null;
    currentPage?: number;
    lastPage?: number;
    onPageChange?: (page: number) => void;
    className?: string;
}

export function Pagination({
    pagination = null,
    currentPage,
    lastPage,
    onPageChange,
    className = '',
}: PaginationProps) {
    // Supershop-style Laravel paginator mode
    if (pagination) {
        const resolvedLinks = pagination.links ?? [];
        const resolvedFrom = pagination.from ?? 0;
        const resolvedTo = pagination.to ?? 0;
        const resolvedTotal = pagination.total ?? 0;

        if (resolvedLinks.length === 0 && resolvedTotal === 0) {
            return null;
        }

        return (
            <div
                className={`flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3 sm:flex-row ${className}`}
            >
                <div className="text-xs text-slate-500 sm:text-sm">
                    {resolvedTotal > 0 ? (
                        <>
                            Showing <span className="font-semibold text-slate-700">{resolvedFrom || 1}</span> to{' '}
                            <span className="font-semibold text-slate-700">{resolvedTo || resolvedTotal}</span> of{' '}
                            <span className="font-semibold text-slate-700">{resolvedTotal.toLocaleString()}</span> entries
                        </>
                    ) : (
                        <span>Showing 0 to 0 of 0 entries</span>
                    )}
                </div>

                <div className="flex select-none items-center space-x-1 sm:space-x-1.5">
                    {resolvedLinks.map((link, index) => {
                        const isPrev = index === 0;
                        const isNext = index === resolvedLinks.length - 1;
                        const isDots = link.label === '...' || link.label.includes('...');

                        if (isDots) {
                            return (
                                <span
                                    key={index}
                                    className="px-1.5 py-1 text-sm font-semibold tracking-wider text-slate-400"
                                >
                                    ...
                                </span>
                            );
                        }

                        const content = isPrev ? (
                            <ChevronLeft size={16} strokeWidth={2.2} className="text-slate-700" />
                        ) : isNext ? (
                            <ChevronRight size={16} strokeWidth={2.2} className="text-slate-700" />
                        ) : (
                            <span className="font-medium">{link.label}</span>
                        );

                        if (!link.url) {
                            return (
                                <span
                                    key={index}
                                    className="flex h-8 min-w-[34px] cursor-not-allowed items-center justify-center rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-300"
                                >
                                    {isPrev ? (
                                        <ChevronLeft size={16} strokeWidth={2} className="text-slate-300" />
                                    ) : isNext ? (
                                        <ChevronRight size={16} strokeWidth={2} className="text-slate-300" />
                                    ) : (
                                        content
                                    )}
                                </span>
                            );
                        }

                        if (link.active) {
                            return (
                                <span
                                    key={index}
                                    className="flex h-8 min-w-[34px] cursor-default items-center justify-center rounded-md border border-slate-300/90 bg-slate-200/90 px-2.5 text-xs font-bold text-primary"
                                >
                                    {content}
                                </span>
                            );
                        }

                        return (
                            <Link
                                key={index}
                                href={link.url}
                                preserveScroll
                                preserveState
                                className={`flex h-8 min-w-[34px] items-center justify-center rounded-md border border-slate-300/80 bg-white px-2.5 text-xs transition-colors hover:border-slate-400 hover:bg-slate-50 ${
                                    isPrev || isNext ? 'text-slate-700' : 'font-medium text-primary hover:text-primary/90'
                                }`}
                            >
                                {content}
                            </Link>
                        );
                    })}
                </div>
            </div>
        );
    }

    // Legacy simple callback mode
    if (!currentPage || !lastPage || !onPageChange || lastPage <= 1) {
        return null;
    }

    return (
        <nav className={`flex items-center justify-center gap-2 ${className}`} aria-label="Pagination">
            <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 1}
            >
                <ChevronLeft className="h-4 w-4" />
                Previous
            </Button>
            <span className="px-3 text-sm text-muted-foreground">
                Page {currentPage} of {lastPage}
            </span>
            <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= lastPage}
            >
                Next
                <ChevronRight className="h-4 w-4" />
            </Button>
        </nav>
    );
}
