import React, { useMemo, useState } from 'react';
import { Link2, Upload, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ImagePreview } from '@/components/ui/image-preview';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface MediaPickerProps {
    label: string;
    accept?: 'image' | 'video';
    urlValue: string;
    fileValue: File | null;
    onUrlChange: (url: string) => void;
    onFileChange: (file: File | null) => void;
    error?: string;
    placeholder?: string;
}

export function MediaPicker({
    label,
    accept = 'image',
    urlValue,
    fileValue,
    onUrlChange,
    onFileChange,
    error,
    placeholder = 'https://...',
}: MediaPickerProps) {
    const [mode, setMode] = useState<'upload' | 'url'>(urlValue ? 'url' : 'upload');

    const previewUrl = useMemo(() => {
        if (fileValue) return URL.createObjectURL(fileValue);
        return urlValue || '';
    }, [fileValue, urlValue]);

    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5">
                    {accept === 'video' && <Video className="h-3.5 w-3.5 text-slate-500" />}
                    {label}
                </Label>
                <div className="flex items-center gap-1">
                    <Button
                        type="button"
                        size="sm"
                        variant={mode === 'upload' ? 'default' : 'outline'}
                        onClick={() => setMode('upload')}
                    >
                        <Upload />
                        Upload
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        variant={mode === 'url' ? 'default' : 'outline'}
                        onClick={() => setMode('url')}
                    >
                        <Link2 />
                        URL
                    </Button>
                </div>
            </div>

            {mode === 'upload' ? (
                <Input
                    type="file"
                    accept={accept === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/*'}
                    onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
                    error={error}
                />
            ) : (
                <Input
                    type="url"
                    value={urlValue}
                    onChange={(e) => {
                        onUrlChange(e.target.value);
                        onFileChange(null);
                    }}
                    placeholder={placeholder}
                    error={error}
                />
            )}

            {accept === 'image' && previewUrl && (
                <ImagePreview
                    src={previewUrl}
                    alt={`${label} preview`}
                    onRemove={() => {
                        onFileChange(null);
                        onUrlChange('');
                    }}
                />
            )}

            {accept === 'video' && fileValue && (
                <p className="text-xs text-emerald-600">Selected: {fileValue.name}</p>
            )}
        </div>
    );
}
