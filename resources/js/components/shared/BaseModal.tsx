import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BaseModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: React.ReactNode;
    description?: React.ReactNode;
    maxWidthClass?: string;
    headerActions?: React.ReactNode;
    showCloseButton?: boolean;
    children: React.ReactNode;
}

export function BaseModal({
    open,
    onOpenChange,
    title,
    description,
    maxWidthClass = 'max-w-md',
    headerActions,
    showCloseButton = true,
    children,
}: BaseModalProps) {
    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="modal-overlay fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-2xs print:hidden" />
                <Dialog.Content
                    onPointerDownOutside={(e) => {
                        if ((e.target as HTMLElement | null)?.closest('[data-searchable-select-dropdown]')) {
                            e.preventDefault();
                        }
                    }}
                    onInteractOutside={(e) => {
                        if ((e.target as HTMLElement | null)?.closest('[data-searchable-select-dropdown]')) {
                            e.preventDefault();
                        }
                    }}
                    className={cn(
                        'modal-content fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl focus:outline-none sm:p-6 print:static print:inset-auto print:max-h-none print:w-full print:max-w-none print:translate-x-0 print:translate-y-0 print:overflow-visible print:rounded-none print:border-0 print:bg-white print:p-0 print:shadow-none',
                        maxWidthClass
                    )}
                >
                    <div className="mb-4 flex items-start justify-between gap-2 print:hidden">
                        <div>
                            <Dialog.Title className="text-base font-bold text-foreground sm:text-lg">
                                {title}
                            </Dialog.Title>
                            {description && (
                                <Dialog.Description className="mt-1 text-xs text-muted-foreground sm:text-sm">
                                    {description}
                                </Dialog.Description>
                            )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                            {headerActions}
                            {showCloseButton && (
                                <Dialog.Close asChild>
                                    <Button type="button" variant="ghost" size="icon" aria-label="Close modal">
                                        <X className="h-4 w-4" />
                                    </Button>
                                </Dialog.Close>
                            )}
                        </div>
                    </div>

                    {children}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
