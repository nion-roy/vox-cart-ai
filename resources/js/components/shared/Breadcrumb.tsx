import React from 'react';
import { Link } from '@inertiajs/react';

export interface BreadcrumbItem {
    label: string;
    href?: string;
    uppercase?: boolean;
}

interface BreadcrumbProps {
    items: BreadcrumbItem[];
    className?: string;
}

export function Breadcrumb({ items, className = '' }: BreadcrumbProps) {
    return (
        <nav
            aria-label="Breadcrumb"
            className={`flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground ${className}`}
        >
            <Link href="/" className="transition-colors hover:text-foreground">
                Home
            </Link>
            {items.map((item, idx) => {
                const isLast = idx === items.length - 1;
                return (
                    <React.Fragment key={`${item.label}-${idx}`}>
                        <span>/</span>
                        {item.href && !isLast ? (
                            <Link
                                href={item.href}
                                className={`transition-colors hover:text-foreground ${
                                    item.uppercase ? 'uppercase' : ''
                                }`}
                            >
                                {item.label}
                            </Link>
                        ) : (
                            <span
                                className={`line-clamp-1 font-medium text-foreground ${
                                    item.uppercase ? 'uppercase' : ''
                                }`}
                            >
                                {item.label}
                            </span>
                        )}
                    </React.Fragment>
                );
            })}
        </nav>
    );
}
