import React, { useEffect, useRef, useState } from 'react';
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    Eraser,
    Image as ImageIcon,
    Italic,
    Link as LinkIcon,
    List,
    ListOrdered,
    Quote,
    Redo,
    Strikethrough,
    Underline,
    Undo,
    Upload,
    Video,
    X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    placeholder?: string;
    className?: string;
    minHeight?: number;
}

type ActivePanel = 'none' | 'link' | 'image' | 'video';

function toEmbedHtml(rawUrl: string): string {
    const url = rawUrl.trim();
    if (!url) return '';

    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/);
    if (ytMatch) {
        return `<iframe src="https://www.youtube.com/embed/${ytMatch[1]}" frameborder="0" allowfullscreen style="width:100%;aspect-ratio:16/9;border-radius:12px;"></iframe><p><br></p>`;
    }

    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
    if (vimeoMatch) {
        return `<iframe src="https://player.vimeo.com/video/${vimeoMatch[1]}" frameborder="0" allowfullscreen style="width:100%;aspect-ratio:16/9;border-radius:12px;"></iframe><p><br></p>`;
    }

    return `<video src="${url}" controls style="width:100%;border-radius:12px;"></video><p><br></p>`;
}

export function RichTextEditor({
    value,
    onChange,
    placeholder = 'Write and format your content...',
    className,
    minHeight = 260,
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const savedSelectionRef = useRef<Range | null>(null);

    const [sourceMode, setSourceMode] = useState(false);
    const [activePanel, setActivePanel] = useState<ActivePanel>('none');
    const [inputUrl, setInputUrl] = useState('');
    const [blockTag, setBlockTag] = useState('P');

    useEffect(() => {
        const el = editorRef.current;
        if (!el || sourceMode) return;
        if (el.innerHTML !== (value || '')) {
            el.innerHTML = value || '';
        }
    }, [value, sourceMode]);

    const saveSelection = () => {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
            savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
        }
    };

    const restoreSelection = () => {
        const el = editorRef.current;
        if (!el) return;
        el.focus();
        const sel = window.getSelection();
        if (sel && savedSelectionRef.current) {
            sel.removeAllRanges();
            sel.addRange(savedSelectionRef.current);
        }
    };

    const emitChange = () => {
        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    const exec = (command: string, commandValue?: string) => {
        restoreSelection();
        document.execCommand(command, false, commandValue);
        emitChange();
    };

    const togglePanel = (panel: ActivePanel) => {
        saveSelection();
        setInputUrl('');
        setActivePanel((prev) => (prev === panel ? 'none' : panel));
    };

    const insertHtmlAtCursor = (html: string) => {
        restoreSelection();
        document.execCommand('insertHTML', false, html);
        emitChange();
    };

    const handleInsertUrl = () => {
        const url = inputUrl.trim();
        if (!url) return;

        if (activePanel === 'link') {
            exec('createLink', url);
        } else if (activePanel === 'image') {
            insertHtmlAtCursor(
                `<img src="${url}" alt="Image" style="max-width:100%;border-radius:12px;margin:8px 0;" />`
            );
        } else if (activePanel === 'video') {
            insertHtmlAtCursor(toEmbedHtml(url));
        }

        setInputUrl('');
        setActivePanel('none');
    };

    const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                insertHtmlAtCursor(
                    `<img src="${reader.result}" alt="${file.name}" style="max-width:100%;border-radius:12px;margin:8px 0;" />`
                );
                setActivePanel('none');
            }
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const toolbarBtnClass =
        'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-muted hover:text-foreground';

    return (
        <div className={cn('rounded-xl border border-input bg-card text-sm', className)}>
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/30 px-2.5 py-1.5">
                <select
                    value={blockTag}
                    disabled={sourceMode}
                    onChange={(e) => {
                        const tag = e.target.value;
                        setBlockTag(tag);
                        exec('formatBlock', tag);
                    }}
                    className="h-7 rounded-md border border-input bg-card px-2 text-xs font-medium text-foreground focus:outline-none disabled:opacity-50"
                    title="Text style"
                >
                    <option value="P">Normal</option>
                    <option value="H1">Heading 1</option>
                    <option value="H2">Heading 2</option>
                    <option value="H3">Heading 3</option>
                </select>

                <span className="mx-1 h-4 w-px bg-border" />

                <button type="button" disabled={sourceMode} onClick={() => exec('bold')} className={toolbarBtnClass} title="Bold">
                    <Bold className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('italic')} className={toolbarBtnClass} title="Italic">
                    <Italic className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('underline')} className={toolbarBtnClass} title="Underline">
                    <Underline className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('strikeThrough')} className={toolbarBtnClass} title="Strikethrough">
                    <Strikethrough className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-border" />

                <button type="button" disabled={sourceMode} onClick={() => exec('insertUnorderedList')} className={toolbarBtnClass} title="Bullet List">
                    <List className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('insertOrderedList')} className={toolbarBtnClass} title="Numbered List">
                    <ListOrdered className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('formatBlock', 'BLOCKQUOTE')} className={toolbarBtnClass} title="Quote">
                    <Quote className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-border" />

                <button type="button" disabled={sourceMode} onClick={() => exec('justifyLeft')} className={toolbarBtnClass} title="Align Left">
                    <AlignLeft className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('justifyCenter')} className={toolbarBtnClass} title="Align Center">
                    <AlignCenter className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('justifyRight')} className={toolbarBtnClass} title="Align Right">
                    <AlignRight className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-border" />

                <button
                    type="button"
                    disabled={sourceMode}
                    onClick={() => togglePanel('link')}
                    className={cn(toolbarBtnClass, activePanel === 'link' && 'bg-primary/15 text-primary')}
                    title="Insert Link"
                >
                    <LinkIcon className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    disabled={sourceMode}
                    onClick={() => togglePanel('image')}
                    className={cn(toolbarBtnClass, activePanel === 'image' && 'bg-primary/15 text-primary')}
                    title="Insert Image"
                >
                    <ImageIcon className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    disabled={sourceMode}
                    onClick={() => togglePanel('video')}
                    className={cn(toolbarBtnClass, activePanel === 'video' && 'bg-primary/15 text-primary')}
                    title="Insert Video (YouTube / Vimeo / MP4)"
                >
                    <Video className="h-3.5 w-3.5" />
                </button>

                <span className="mx-1 h-4 w-px bg-border" />

                <button type="button" disabled={sourceMode} onClick={() => exec('undo')} className={toolbarBtnClass} title="Undo">
                    <Undo className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('redo')} className={toolbarBtnClass} title="Redo">
                    <Redo className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={sourceMode} onClick={() => exec('removeFormat')} className={toolbarBtnClass} title="Clear Formatting">
                    <Eraser className="h-3.5 w-3.5" />
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setActivePanel('none');
                        setSourceMode((prev) => !prev);
                    }}
                    className={cn(
                        'ml-auto inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-semibold transition-colors',
                        sourceMode ? 'bg-primary text-primary-foreground' : 'text-slate-600 hover:bg-muted'
                    )}
                    title="Toggle HTML Source"
                >
                    <Code className="h-3.5 w-3.5" />
                    <span>HTML</span>
                </button>
            </div>

            {/* Inline Insert Bar (never blocked by modal FocusScope!) */}
            {activePanel !== 'none' && !sourceMode && (
                <div className="flex flex-wrap items-center gap-2 border-b border-border bg-primary/5 px-3 py-2">
                    <input
                        type="url"
                        value={inputUrl}
                        onChange={(e) => setInputUrl(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                                e.preventDefault();
                                handleInsertUrl();
                            }
                        }}
                        placeholder={
                            activePanel === 'link'
                                ? 'Paste link URL (https://...)'
                                : activePanel === 'image'
                                  ? 'Paste image URL (https://...)'
                                  : 'Paste YouTube, Vimeo, or MP4 video URL'
                        }
                        className="h-8 min-w-[200px] flex-1 rounded-lg border border-input bg-card px-2.5 text-xs focus:border-primary focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={handleInsertUrl}
                        className="h-8 cursor-pointer rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                    >
                        Insert
                    </button>
                    {activePanel === 'image' && (
                        <>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleImageFile}
                                className="hidden"
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-input bg-card px-2.5 text-xs font-semibold text-foreground hover:bg-muted"
                            >
                                <Upload className="h-3.5 w-3.5" />
                                Upload
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={() => setActivePanel('none')}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                        aria-label="Close insert bar"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}

            {/* Editor Body */}
            {sourceMode ? (
                <textarea
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    style={{ minHeight }}
                    placeholder="<p>Write HTML here...</p>"
                    className="w-full resize-y rounded-b-xl bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:outline-none"
                />
            ) : (
                <div className="relative">
                    {(!value || value === '<br>' || value === '<p><br></p>') && (
                        <span className="pointer-events-none absolute left-3.5 top-3 text-sm text-muted-foreground/70">
                            {placeholder}
                        </span>
                    )}
                    <div
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onInput={emitChange}
                        onBlur={emitChange}
                        onKeyUp={saveSelection}
                        onMouseUp={saveSelection}
                        style={{ minHeight }}
                        className="w-full rounded-b-xl px-3.5 py-3 text-sm leading-relaxed text-foreground focus:outline-none [&_a]:text-primary [&_a]:underline [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_blockquote]:italic [&_h1]:my-2 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:my-2 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:my-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5"
                    />
                </div>
            )}
        </div>
    );
}
