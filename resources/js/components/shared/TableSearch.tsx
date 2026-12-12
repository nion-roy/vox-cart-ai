import React from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { PerPageSelect } from '@/components/shared/PerPageSelect';

interface TableSearchProps {
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    perPage?: number | string | null;
    onPerPageChange?: ((value: string) => void) | null;
    options?: number[];
    showPerPage?: boolean;
    className?: string;
}

export function TableSearch({
    value,
    onChange,
    placeholder = 'Search...',
    perPage = null,
    onPerPageChange = null,
    options = [10, 25, 50, 100],
    showPerPage = true,
    className = '',
}: TableSearchProps) {
    return (
        <div className={`flex min-w-0 flex-1 items-center gap-2 ${className}`}>
            {showPerPage && (
                <PerPageSelect value={perPage} onChange={onPerPageChange} options={options} />
            )}
            <div className="min-w-0 flex-1">
                <Input
                    type="text"
                    leftIcon={Search}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                />
            </div>
        </div>
    );
}
