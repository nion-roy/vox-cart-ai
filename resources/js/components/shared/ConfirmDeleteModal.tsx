import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="modal-overlay fixed inset-0 z-50 bg-slate-950/50" />
                <Dialog.Content className="modal-content fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl focus:outline-none">
                    <Dialog.Title className="text-base font-bold text-slate-900">{title}</Dialog.Title>
                    <Dialog.Description className="mt-2 text-sm text-slate-600">
                        Are you sure you want to delete{' '}
                        {itemName && <span className="font-semibold text-slate-900">{itemName}</span>}?{' '}
                        {description ?? 'This action cannot be undone.'}
                    </Dialog.Description>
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
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
