import React from 'react';
import { BaseModal } from '@/components/shared/BaseModal';

interface FormModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    maxWidthClass?: string;
    headerActions?: React.ReactNode;
    children: React.ReactNode;
}

export function FormModal(props: FormModalProps) {
    return <BaseModal {...props} />;
}
