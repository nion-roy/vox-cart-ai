import React from 'react';
import { sanitizeHtml } from '@/lib/utils';

interface RichHtmlContentProps {
    content?: string | null;
    className?: string;
}

export function RichHtmlContent({ content, className = '' }: RichHtmlContentProps) {
    if (!content || !content.trim()) {
        return null;
    }

    const hasHtmlTags = /<[a-z][\s\S]*>/i.test(content);

    if (!hasHtmlTags) {
        return (
            <div className={`whitespace-pre-line text-sm leading-relaxed text-muted-foreground ${className}`}>
                {content}
            </div>
        );
    }

    return (
        <div
            className={`text-sm leading-relaxed text-slate-700 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:bg-primary/5 [&_blockquote]:py-2 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h1]:mb-2.5 [&_h1]:mt-4 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-foreground [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground [&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground [&_hr]:my-5 [&_hr]:border-border [&_iframe]:my-4 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-xl [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-6 [&_p]:mb-2.5 [&_strong]:font-semibold [&_strong]:text-foreground [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:p-2 [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:p-2 [&_th]:text-left [&_th]:font-semibold [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-6 [&_video]:my-4 [&_video]:w-full [&_video]:rounded-xl ${className}`}
            dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
        />
    );
}
