import React from 'react';
import { Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BaseModal } from '@/components/shared/BaseModal';

interface ConfirmDeleteModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    itemName?: string | null;
    description?: string;
    loading?: boolean;
    onConfirm: () => void;
}

export function ConfirmDeleteModal({
    open,
    onOpenChange,
    title,
    itemName,
    description,
    loading = false,
    onConfirm,
}: ConfirmDeleteModalProps) {
    return (
        <BaseModal
            open={open}
            onOpenChange={onOpenChange}
            title={title}
            maxWidthClass="max-w-sm"
            showCloseButton={false}
        >
            <p className="text-sm text-slate-600">
                Are you sure you want to delete{' '}
                {itemName && <span className="font-semibold text-slate-900">{itemName}</span>}?{' '}
                {description ?? 'This action cannot be undone.'}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={loading}
                >
                    <X />
                    Cancel
                </Button>
                <Button type="button" variant="destructive" loading={loading} onClick={onConfirm}>
                    <Trash2 />
                    Delete
                </Button>
            </div>
        </BaseModal>
    );
}
