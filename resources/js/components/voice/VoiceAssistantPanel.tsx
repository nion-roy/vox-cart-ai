import React, { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import { Mic, MicOff, Send, Volume2, VolumeX, X, Square, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSpeech } from '@/hooks/useSpeech';
import { formatPrice } from '@/lib/utils';
import type { Product } from '@/types';

interface ImagePreviewData {
    product_id: number;
    product_name: string;
    product_slug: string;
    url: string;
    index: number;
    total: number;
    zoom: number;
    pan: 'center' | 'left' | 'right' | 'top' | string;
}

interface VoiceMessageItem {
    id: number | string;
    role: 'user' | 'assistant';
    content: string;
    products?: Product[];
    imagePreview?: ImagePreviewData | null;
    checkoutUrl?: string | null;
    orderUrl?: string | null;
    confirmation?: {
        token: string;
        intent?: string;
        summary: string;
    } | null;
}

interface VoiceAssistantPanelProps {
    open: boolean;
    onClose: () => void;
}

export function VoiceAssistantPanel({ open, onClose }: VoiceAssistantPanelProps) {
    const {
        language,
        listening,
        speaking,
        muted,
        setMuted,
        transcript,
        error,
        speechSupported,
        startListening,
        stopListening,
        speak,
        stopSpeaking,
    } = useSpeech('en-US');

    const [messages, setMessages] = useState<VoiceMessageItem[]>(() => {
        if (typeof window === 'undefined') return [];
        try {
            const cached = window.sessionStorage.getItem('voxcart_voice_messages');
            return cached ? (JSON.parse(cached) as VoiceMessageItem[]) : [];
        } catch {
            return [];
        }
    });
    const [historyLoaded, setHistoryLoaded] = useState(false);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const [viewportStyle, setViewportStyle] = useState<{ height?: string; maxHeight?: string; bottom?: string }>({});
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    useEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    }, [inputText]);

    const scrollToBottom = () => {
        const el = scrollContainerRef.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
    };

    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            window.sessionStorage.setItem('voxcart_voice_messages', JSON.stringify(messages.slice(-30)));
        } catch {
            // ignore storage errors
        }
    }, [messages]);

    useEffect(() => {
        if (!open) return;
        scrollToBottom();
        const raf = requestAnimationFrame(scrollToBottom);
        const timer = setTimeout(scrollToBottom, 120);
        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(timer);
        };
    }, [messages, listening, loading, open, viewportStyle.height, viewportStyle.maxHeight]);

    useEffect(() => {
        if (!open || typeof window === 'undefined' || !window.visualViewport) return;

        const updateViewport = () => {
            const vv = window.visualViewport;
            if (!vv) return;
            const keyboardOffset = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
            const isMobile = window.innerWidth < 640;
            if (isMobile) {
                const next = {
                    height: `${Math.round(vv.height)}px`,
                    maxHeight: `${Math.round(vv.height)}px`,
                    bottom: `${keyboardOffset}px`,
                };
                setViewportStyle((prev) =>
                    prev.height === next.height && prev.maxHeight === next.maxHeight && prev.bottom === next.bottom
                        ? prev
                        : next
                );
            } else {
                const next = {
                    maxHeight: `${Math.round(vv.height * 0.72)}px`,
                    bottom: `${keyboardOffset + 20}px`,
                };
                setViewportStyle((prev) =>
                    prev.height === undefined && prev.maxHeight === next.maxHeight && prev.bottom === next.bottom
                        ? prev
                        : next
                );
            }
            requestAnimationFrame(scrollToBottom);
        };

        updateViewport();
        window.visualViewport.addEventListener('resize', updateViewport);
        window.visualViewport.addEventListener('scroll', updateViewport);
        return () => {
            window.visualViewport?.removeEventListener('resize', updateViewport);
            window.visualViewport?.removeEventListener('scroll', updateViewport);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        axios
            .get('/api/v1/voice/history')
            .then((res) => {
                const loaded = (res.data.messages ?? []).map(
                    (m: { id: number; role: 'user' | 'assistant'; content: string; structured_payload?: { data?: { products?: Product[] }; confirmation?: { token: string; summary: string } } }) => ({
                        id: m.id,
                        role: m.role,
                        content: m.content,
                        products: m.structured_payload?.data?.products,
                        confirmation: m.structured_payload?.confirmation ?? null,
                    })
                );
                setMessages(loaded);
            })
            .catch(() => {})
            .finally(() => setHistoryLoaded(true));
    }, [open]);

    const sendMessage = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed || loading) return;

        setInputText('');
        setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: trimmed }]);
        setLoading(true);

        try {
            const res = await axios.post('/api/v1/voice/message', {
                message: trimmed,
                language,
                page_path: typeof window !== 'undefined' ? window.location.pathname : null,
            });

            const reply = res.data.reply as string;
            const products = res.data.data?.products as Product[] | undefined;
            const imagePreview = (res.data.data?.image_preview as ImagePreviewData | undefined) ?? null;
            const checkoutUrl = (res.data.data?.checkout_url as string | undefined) ?? null;
            const orderUrl = (res.data.data?.order_url as string | undefined) ?? null;
            const navigateTo = (res.data.data?.navigate_to as string | undefined) ?? null;
            const checkoutFields = res.data.data?.checkout_fields as Record<string, string> | undefined;
            const confirmation = res.data.confirmation ?? null;
            const cartData = res.data.data?.cart as { items_count?: number } | undefined;

            if (typeof window !== 'undefined') {
                if (typeof cartData?.items_count === 'number') {
                    window.dispatchEvent(
                        new CustomEvent('voxcart:cart-updated', { detail: { items_count: cartData.items_count } })
                    );
                } else if (orderUrl) {
                    window.dispatchEvent(
                        new CustomEvent('voxcart:cart-updated', { detail: { items_count: 0 } })
                    );
                }
            }

            if (checkoutFields && typeof window !== 'undefined') {
                window.sessionStorage.setItem('voxcart_checkout_draft', JSON.stringify(checkoutFields));
                window.dispatchEvent(new CustomEvent('voxcart:checkout-update', { detail: checkoutFields }));
            }

            if (res.data.data?.clear_checkout_draft && typeof window !== 'undefined') {
                window.sessionStorage.removeItem('voxcart_checkout_draft');
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: res.data.message_id ?? `a-${Date.now()}`,
                    role: 'assistant',
                    content: reply,
                    products,
                    imagePreview,
                    checkoutUrl,
                    orderUrl,
                    confirmation,
                },
            ]);
            speak(reply, res.data.language);

            if (navigateTo && typeof window !== 'undefined' && window.location.pathname !== navigateTo) {
                router.visit(navigateTo);
            }
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: `e-${Date.now()}`,
                    role: 'assistant',
                    content: 'Sorry, I encountered an error processing that request. Please try again.',
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            style={viewportStyle}
            aria-hidden={!open}
            className={`fixed inset-0 z-50 flex h-dvh flex-col bg-card shadow-2xl transition-all duration-300 ease-out will-change-transform sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[540px] sm:max-h-[75vh] sm:w-[400px] sm:rounded-2xl sm:border sm:border-border sm:ring-1 sm:ring-primary/15 print:hidden ${
                open
                    ? 'pointer-events-auto translate-y-0 opacity-100 sm:scale-100'
                    : 'pointer-events-none translate-y-6 opacity-0 sm:scale-95'
            }`}
        >
            <div className="flex select-none items-center justify-between gap-2 border-b border-border px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <Sparkles className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-foreground">VoxCart Voice AI</h2>
                        <p className="truncate text-[11px] text-muted-foreground">Bangla &amp; English AI</p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setMuted(!muted)} title={muted ? 'Unmute' : 'Mute'}>
                        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close assistant">
                        <X className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <div
                ref={scrollContainerRef}
                onScroll={() => {
                    if (typeof window !== 'undefined') {
                        window.getSelection()?.removeAllRanges();
                    }
                    if (
                        typeof document !== 'undefined' &&
                        document.activeElement === textareaRef.current
                    ) {
                        textareaRef.current?.blur();
                    }
                }}
                className="min-h-0 flex-1 touch-pan-y select-none space-y-4 overflow-y-auto overscroll-contain p-4"
            >
                {historyLoaded && messages.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                        <p className="font-semibold text-foreground">Try saying or typing:</p>
                        <ul className="mt-2 space-y-1">
                            <li>• “Show me Samsung phones”</li>
                            <li>• “Add the first one to my cart”</li>
                            <li>• “View my cart”</li>
                            <li>• “Where is my order?”</li>
                        </ul>
                    </div>
                )}

                {messages.map((msg) => (
                    <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div
                            className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${
                                msg.role === 'user'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-foreground'
                            }`}
                        >
                            {msg.content}
                        </div>

                        {msg.imagePreview && (
                            <div className="mt-2 w-full overflow-hidden rounded-xl border border-border bg-card">
                                <div className="aspect-4/3 w-full overflow-hidden bg-slate-100">
                                    <img
                                        src={msg.imagePreview.url}
                                        alt={msg.imagePreview.product_name}
                                        style={{
                                            transform: `scale(${msg.imagePreview.zoom})`,
                                            transformOrigin:
                                                msg.imagePreview.pan === 'left'
                                                    ? 'left center'
                                                    : msg.imagePreview.pan === 'right'
                                                      ? 'right center'
                                                      : msg.imagePreview.pan === 'top'
                                                        ? 'center top'
                                                        : 'center center',
                                        }}
                                        className="h-full w-full object-cover transition-transform duration-300"
                                    />
                                </div>
                                <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                    <Link
                                        href={`/products/${msg.imagePreview.product_slug}`}
                                        className="truncate font-semibold text-foreground hover:text-primary"
                                    >
                                        {msg.imagePreview.product_name}
                                    </Link>
                                    <span className="shrink-0 text-muted-foreground">
                                        {Math.round(msg.imagePreview.zoom * 100)}%
                                    </span>
                                </div>
                            </div>
                        )}

                        {msg.products && msg.products.length > 0 && (
                            <div className="mt-2 grid w-full gap-2">
                                {msg.products.slice(0, 3).map((p, idx) => (
                                    <Link
                                        key={p.id}
                                        href={`/products/${p.slug}`}
                                        className="flex items-center justify-between rounded-xl border border-border bg-card p-2.5 text-xs hover:border-primary/40"
                                    >
                                        <span className="font-medium text-foreground">
                                            #{idx + 1} {p.name}
                                        </span>
                                        <span className="font-bold text-primary">{formatPrice(p.effective_price)}</span>
                                    </Link>
                                ))}
                            </div>
                        )}

                    </div>
                ))}

                {listening && (
                    <div className="rounded-xl bg-indigo-50 p-3 text-xs font-medium text-indigo-700">
                        Listening ({language})... {transcript || 'Speak now'}
                    </div>
                )}
                {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</div>}
            </div>

            <div className="space-y-2 p-3">
                {speaking && (
                    <Button type="button" variant="outline" size="sm" onClick={stopSpeaking} className="w-full gap-1.5">
                        <Square className="h-3.5 w-3.5" /> Stop Speaking
                    </Button>
                )}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        sendMessage(inputText);
                    }}
                    className="flex items-end gap-2"
                >
                    <Button
                        type="button"
                        variant={listening ? 'destructive' : 'outline'}
                        size="icon"
                        className="shrink-0"
                        disabled={!speechSupported}
                        onClick={() => (listening ? stopListening() : startListening((text) => sendMessage(text)))}
                        title={speechSupported ? 'Voice input' : 'Speech recognition unavailable in this browser'}
                    >
                        {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </Button>
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onFocus={() => setTimeout(scrollToBottom, 150)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                if (inputText.trim() && !loading) {
                                    sendMessage(inputText);
                                }
                            }
                        }}
                        placeholder="Ask your query..."
                        disabled={loading}
                        className="min-h-10 max-h-36 flex-1 resize-none overflow-y-auto overscroll-contain rounded-lg border border-input bg-card px-3 py-2 text-base leading-snug text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none disabled:opacity-50 sm:text-sm"
                    />
                    <Button type="submit" size="icon" className="shrink-0" loading={loading} disabled={!inputText.trim()}>
                        {!loading && <Send className="h-4 w-4" />}
                    </Button>
                </form>
            </div>
        </div>
    );
}
