import React, { useMemo, useRef } from 'react';
import JoditEditor from 'jodit-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    className?: string;
    minHeight?: number;
}

export function RichTextEditor({
    value,
    onChange,
    placeholder = 'Write detailed product description...',
    className,
    minHeight = 280,
}: RichTextEditorProps) {
    const editorRef = useRef(null);

    const config = useMemo(
        () => ({
            readonly: false,
            placeholder,
            minHeight,
            toolbarAdaptive: false,
            askBeforePasteHTML: false,
            askBeforePasteFromWord: false,
            defaultActionOnPaste: 'insert_clear_html' as const,
            uploader: {
                insertImageAsBase64URI: true,
            },
            image: {
                editSrc: true,
                editAlt: true,
                editTitle: true,
                editWidth: true,
                editHeight: true,
                editMargin: true,
                editClass: true,
                editBorderRadius: true,
                useImageEditor: true,
            },
            resizer: {
                showSize: true,
                hideSizeTimeout: 1000,
                useAspectRatio: true,
                forImageChangeAttributes: true,
                min_width: 40,
                min_height: 40,
            },
            buttons: [
                'bold',
                'italic',
                'underline',
                'strikethrough',
                '|',
                'ul',
                'ol',
                '|',
                'font',
                'fontsize',
                'paragraph',
                '|',
                'brush',
                'align',
                '|',
                'image',
                'video',
                'table',
                'link',
                'hr',
                '|',
                'undo',
                'redo',
                '|',
                'eraser',
                'source',
                'fullsize',
            ],
            showCharsCounter: true,
            showWordsCounter: true,
            showXPathInStatusbar: false,
        }),
        [placeholder, minHeight]
    );

    return (
        <div className={cn('overflow-hidden rounded-xl border border-input bg-card', className)}>
            <JoditEditor
                ref={editorRef}
                value={value || ''}
                config={config}
                onBlur={(newContent) => onChange(newContent)}
                onChange={(newContent) => onChange(newContent)}
            />
        </div>
    );
}
