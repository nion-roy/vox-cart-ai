import React, { useMemo, useRef } from 'react';
import JoditEditor from 'jodit-react';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    minHeight?: number;
}

export function RichTextEditor({
    value,
    onChange,
    placeholder = 'Write and format your content...',
    minHeight = 300,
}: RichTextEditorProps) {
    const initialValueRef = useRef(value);

    const config = useMemo(
        () => ({
            readonly: false,
            placeholder,
            minHeight,
            addNewLine: false,
            toolbarAdaptive: false,
            toolbarButtonSize: 'small' as const,
            statusbar: false,
            askBeforePasteHTML: false,
            askBeforePasteFromWord: false,
            uploader: {
                insertImageAsBase64URI: true,
            },
            style: {
                fontSize: '14px',
                lineHeight: '1.6',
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
                'brush',
                'paragraph',
                '|',
                'align',
                '|',
                'link',
                'image',
                'video',
                'table',
                'hr',
                '|',
                'undo',
                'redo',
                '|',
                'source',
            ],
        }),
        [placeholder, minHeight]
    );

    return (
        <div className="rounded-xl border border-input bg-card text-sm [&_.jodit-container]:rounded-xl [&_.jodit-container]:border-0 [&_.jodit-placeholder]:text-sm! [&_.jodit-wysiwyg]:text-sm!">
            <JoditEditor
                value={initialValueRef.current}
                config={config}
                onBlur={(newContent) => onChange(newContent)}
            />
        </div>
    );
}
