import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ImagePreviewProps {
    src: string;
    alt?: string;
    onRemove?: () => void;
    compact?: boolean;
    className?: string;
}

export function ImagePreview({
    src,
    alt = 'Image preview',
    onRemove,
    compact = false,
    className,
}: ImagePreviewProps) {
    if (!src) return null;

    return (
        <div
            className={cn(
                'relative flex items-center justify-center overflow-hidden rounded-xl border border-border bg-slate-50',
                compact ? 'h-24 w-24 p-1' : 'h-36 w-full p-2',
                className
            )}
        >
            <img
                src={src}
                alt={alt}
                className={cn(
                    'rounded-lg object-contain',
                    compact ? 'h-full w-full object-cover' : 'max-h-full max-w-full'
                )}
            />
            {onRemove && (
                <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    onClick={onRemove}
                    title="Remove image"
                    aria-label="Remove image"
                    className="absolute right-2 top-2 h-6 w-6 rounded-full shadow-sm"
                >
                    <X className="h-3.5 w-3.5" />
                </Button>
            )}
        </div>
    );
}
