import React from 'react';
import { Button } from '@/components/ui/button';
import { BaseModal } from '@/components/shared/BaseModal';

interface ConfirmationDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: 'default' | 'destructive';
    loading?: boolean;
    onConfirm: () => void;
}

export function ConfirmationDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'default',
    loading = false,
    onConfirm,
}: ConfirmationDialogProps) {
    return (
        <BaseModal open={open} onOpenChange={onOpenChange} title={title} description={description} maxWidthClass="max-w-md">
            <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                    {cancelLabel}
                </Button>
                <Button variant={variant} onClick={onConfirm} disabled={loading} loading={loading}>
                    {confirmLabel}
                </Button>
            </div>
        </BaseModal>
    );
}
