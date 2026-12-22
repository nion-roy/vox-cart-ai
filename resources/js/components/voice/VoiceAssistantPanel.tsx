import React, { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import axios from 'axios';
import { Mic, MicOff, Send, Volume2, VolumeX, X, Square, Sparkles, RotateCcw, Compass, ShoppingBag, Truck, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSpeech } from '@/hooks/useSpeech';
import { formatPrice } from '@/lib/utils';
import { useLockBodyScroll } from '@/lib/useLockBodyScroll';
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
    productsTotal?: number;
    viewAllUrl?: string | null;
    imagePreview?: ImagePreviewData | null;
    checkoutUrl?: string | null;
    orderUrl?: string | null;
    confirmation?: {
        token: string;
        intent?: string;
        summary: string;
    } | null;
    readyToConfirm?: boolean;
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
    } = useSpeech('bn-BD');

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
    const [resetting, setResetting] = useState(false);
    const [isHoldingMic, setIsHoldingMic] = useState(false);
    const [isMobile, setIsMobile] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth < 640 : false
    );
    const [mobileViewportStyle, setMobileViewportStyle] = useState<React.CSSProperties>({});
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const isPointerDownRef = useRef(false);
    const liveTranscriptRef = useRef('');
    useLockBodyScroll(open);

    const quickSuggestions = [
        { label: 'Featured', query: 'Show me featured products', icon: Sparkles },
        { label: 'Trending', query: 'Show me trending products', icon: Compass },
        { label: 'New Arrivals', query: 'Show me new arrivals products', icon: Package },
        { label: 'View my cart', query: 'View my cart', icon: ShoppingBag },
        { label: 'Track order', query: 'Where is my order?', icon: Package },
        { label: 'Delivery & payment', query: 'What are the delivery charges and payment methods?', icon: Truck },
    ];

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
            window.sessionStorage.setItem('voxcart_voice_messages', JSON.stringify(messages.slice(-100)));
        } catch {
            // ignore storage errors
        }
    }, [messages]);

    useEffect(() => {
        if (!open || typeof window === 'undefined') {
            setMobileViewportStyle({});
            return;
        }

        const syncMobileViewport = () => {
            const mobile = window.innerWidth < 640;
            setIsMobile(mobile);
            if (!mobile) {
                setMobileViewportStyle({});
                return;
            }
            const vv = window.visualViewport;
            if (!vv) {
                setMobileViewportStyle({});
                return;
            }
            setMobileViewportStyle({
                top: `${Math.round(vv.offsetTop)}px`,
                height: `${Math.round(vv.height)}px`,
                bottom: 'auto',
            });
        };

        syncMobileViewport();
        window.visualViewport?.addEventListener('resize', syncMobileViewport);
        window.visualViewport?.addEventListener('scroll', syncMobileViewport);
        window.addEventListener('resize', syncMobileViewport);

        return () => {
            window.visualViewport?.removeEventListener('resize', syncMobileViewport);
            window.visualViewport?.removeEventListener('scroll', syncMobileViewport);
            window.removeEventListener('resize', syncMobileViewport);
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        scrollToBottom();
        const raf = requestAnimationFrame(scrollToBottom);
        const timer = setTimeout(scrollToBottom, 120);
        return () => {
            cancelAnimationFrame(raf);
            clearTimeout(timer);
        };
    }, [messages, listening, loading, open]);

    useEffect(() => {
        if (!open) return;
        axios
            .get('/api/v1/voice/history')
            .then((res) => {
                const loaded = (res.data.messages ?? [])
                    .map(
                        (m: {
                            id: number;
                            role: 'user' | 'assistant';
                            content: string;
                            structured_payload?: {
                                data?: {
                                    products?: Product[];
                                    products_total?: number;
                                    view_all_url?: string | null;
                                    ready_to_confirm?: boolean;
                                };
                                confirmation?: { token: string; summary: string };
                            };
                        }) => ({
                            id: m.id,
                            role: m.role,
                            content: m.content,
                            products: m.structured_payload?.data?.products,
                            productsTotal: m.structured_payload?.data?.products_total,
                            viewAllUrl: m.structured_payload?.data?.view_all_url ?? null,
                            confirmation: m.structured_payload?.confirmation ?? null,
                            readyToConfirm: Boolean(m.structured_payload?.data?.ready_to_confirm),
                        })
                    )
                    .sort((a: VoiceMessageItem, b: VoiceMessageItem) => Number(a.id) - Number(b.id));
                if (loaded.length > 0) {
                    setMessages(loaded);
                }
            })
            .catch(() => {})
            .finally(() => setHistoryLoaded(true));
    }, [open]);

    const applyAssistantResponse = (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        payload: any,
        spokenUserText?: string
    ) => {
        const reply = payload.reply as string;
        const products = payload.data?.products as Product[] | undefined;
        const productsTotal = payload.data?.products_total as number | undefined;
        const viewAllUrl = (payload.data?.view_all_url as string | undefined) ?? null;
        const imagePreview = (payload.data?.image_preview as ImagePreviewData | undefined) ?? null;
        const checkoutUrl = (payload.data?.checkout_url as string | undefined) ?? null;
        const orderUrl = (payload.data?.order_url as string | undefined) ?? null;
        const navigateTo = (payload.data?.navigate_to as string | undefined) ?? null;
        const checkoutFields = payload.data?.checkout_fields as Record<string, string> | undefined;
        const readyToConfirm = Boolean(payload.data?.ready_to_confirm);
        const confirmation = payload.confirmation ?? null;
        const cartData = payload.data?.cart as { items_count?: number } | undefined;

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

        if (payload.data?.clear_checkout_draft && typeof window !== 'undefined') {
            window.sessionStorage.removeItem('voxcart_checkout_draft');
            window.dispatchEvent(
                new CustomEvent('voxcart:checkout-update', {
                    detail: {
                        customer_name: '',
                        customer_phone: '',
                        customer_email: '',
                        address_line_1: '',
                        city: '',
                    },
                })
            );
        }

        if (typeof window !== 'undefined') {
            window.sessionStorage.setItem('voxcart_voice_last_active', String(Date.now()));
        }

        setMessages((prev) => {
            const next = prev.map((m) => (m.readyToConfirm ? { ...m, readyToConfirm: false } : m));
            if (spokenUserText) {
                next.push({ id: `u-${Date.now()}`, role: 'user', content: spokenUserText });
            }
            next.push({
                id: payload.message_id ?? `a-${Date.now()}`,
                role: 'assistant',
                content: reply,
                products,
                productsTotal,
                viewAllUrl,
                imagePreview,
                checkoutUrl,
                orderUrl,
                confirmation,
                readyToConfirm,
            });
            return next;
        });
        speak(reply, payload.language);

        if (navigateTo && typeof window !== 'undefined' && window.location.pathname !== navigateTo) {
            router.visit(navigateTo);
        }
    };

    const sendAudioMessage = async (blob: Blob, mimeType: string) => {
        if (loading) return;
        const liveHint = liveTranscriptRef.current.trim();
        liveTranscriptRef.current = '';
        setInputText('');

        if (typeof window !== 'undefined') {
            window.sessionStorage.setItem('voxcart_voice_last_active', String(Date.now()));
        }
        setLoading(true);
        try {
            const formData = new FormData();
            const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
            formData.append('audio', blob, `voice.${ext}`);
            formData.append('language', language);
            if (liveHint) {
                formData.append('live_transcript', liveHint);
            }
            if (typeof window !== 'undefined' && window.location.pathname) {
                formData.append('page_path', window.location.pathname);
            }

            const res = await axios.post('/api/v1/voice/audio-message', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const spokenText = ((res.data?.transcript as string) || '').trim() || liveHint;
            applyAssistantResponse(res.data, spokenText || undefined);
        } catch {
            // keep chat clean without intrusive error boxes
        } finally {
            setLoading(false);
        }
    };

    const sendMessage = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed || loading) return;

        setInputText('');
        if (typeof window !== 'undefined') {
            window.sessionStorage.setItem('voxcart_voice_last_active', String(Date.now()));
        }
        setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', content: trimmed }]);
        setLoading(true);

        try {
            const res = await axios.post('/api/v1/voice/message', {
                message: trimmed,
                language,
                page_path: typeof window !== 'undefined' ? window.location.pathname : null,
            });

            applyAssistantResponse(res.data);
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

    const handleResetChat = async () => {
        if (resetting || loading) return;
        setResetting(true);
        stopSpeaking();
        setMessages([]);
        setInputText('');
        if (typeof window !== 'undefined') {
            window.sessionStorage.removeItem('voxcart_voice_messages');
            window.sessionStorage.removeItem('voxcart_voice_last_active');
            window.sessionStorage.removeItem('voxcart_checkout_draft');
        }
        try {
            await axios.delete('/api/v1/voice/history');
        } catch {
            // ignore network/CSRF errors after clearing local chat UI
        } finally {
            setResetting(false);
        }
    };

    return (
        <div
            style={mobileViewportStyle}
            aria-hidden={!open}
            className={`fixed inset-0 z-50 flex h-dvh origin-bottom-right flex-col bg-background/85 backdrop-blur-md shadow-2xl transition-all duration-300 ease-out print:hidden lg:flex-row ${
                open
                    ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                    : 'pointer-events-none translate-y-4 scale-95 opacity-0'
            }`}
        >
            {/* Desktop AI Studio Sidebar */}
            <aside className="hidden lg:flex lg:w-80 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-border/80 lg:bg-card/70 lg:p-6 lg:backdrop-blur-md">
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-600 text-primary-foreground shadow-lg shadow-primary/25 ${
                                listening || loading ? 'animate-pulse ring-4 ring-primary/20' : ''
                            }`}
                        >
                            <Sparkles className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="truncate text-base font-bold text-foreground">VoxCart Voice AI</h2>
                            <p className="truncate text-xs text-muted-foreground">Worldwide Multilingual Studio</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border/80 bg-background/70 p-4">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                Status
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                                <span
                                    className={`h-1.5 w-1.5 rounded-full bg-primary ${
                                        listening || loading || speaking ? 'animate-ping' : ''
                                    }`}
                                />
                                {listening ? 'Listening' : loading ? 'Thinking' : speaking ? 'Speaking' : 'Ready'}
                            </span>
                        </div>
                        <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                            Hold the mic button and speak naturally in any language—search products, compare items, or place orders.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                            <Compass className="h-3.5 w-3.5 text-primary" />
                            <span>Quick Suggestions</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                            {quickSuggestions.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.label}
                                        type="button"
                                        disabled={loading}
                                        onClick={() => sendMessage(item.query)}
                                        className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/80 bg-background/80 px-3 py-2.5 text-left text-xs font-medium text-foreground transition-all hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                                    >
                                        <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
                                        <span className="truncate">{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="rounded-xl border border-dashed border-border/80 bg-background/50 p-3 text-[11px] text-muted-foreground">
                    Tip: Say your name, phone, and address together when ordering for instant checkout sync.
                </div>
            </aside>

            {/* Main Chat Workspace */}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                <div className="flex shrink-0 select-none items-center justify-between gap-2 border-b border-border/80 bg-card/80 px-4 py-3 backdrop-blur-md sm:px-6">
                    <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <Sparkles className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                            <h2 className="truncate text-sm font-bold text-foreground">VoxCart Voice AI</h2>
                            <p className="truncate text-[11px] text-muted-foreground">Worldwide Voice Assistant</p>
                        </div>
                    </div>
                    <div className="hidden items-center gap-2 lg:flex">
                        <span className="text-sm font-semibold text-foreground">Conversation</span>
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] text-muted-foreground">
                            {messages.length} messages
                        </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={handleResetChat}
                            disabled={resetting || loading || messages.length === 0}
                            loading={resetting}
                            title="Reset chat"
                            aria-label="Reset chat"
                        >
                            {!resetting && <RotateCcw className="h-4 w-4" />}
                        </Button>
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
                    className="min-h-0 flex-1 touch-pan-y select-text overflow-y-auto overscroll-contain p-4 sm:px-6 sm:py-6"
                >
                    <div className="mx-auto flex w-full max-w-4xl flex-col space-y-4">
                {historyLoaded && messages.length === 0 && (
                    <div className="rounded-2xl border border-dashed border-border bg-card/60 p-5 text-xs text-muted-foreground sm:p-6">
                        <p className="text-sm font-semibold text-foreground">How can I help you today?</p>
                        <p className="mt-1.5 leading-relaxed">
                            Speak or type in any language to search products, compare items, check your cart, or place and track orders.
                        </p>
                    </div>
                )}

                {messages.map((msg) => (
                    <div key={msg.id} className={`flex min-w-0 flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div
                            className={`max-w-[85%] select-text whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${
                                msg.role === 'user'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-foreground'
                            }`}
                        >
                            {msg.content}
                        </div>

                        {msg.readyToConfirm && (
                            <div className="mt-2 flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={loading}
                                    onClick={() => sendMessage('Confirm order')}
                                    className="rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Confirm Order
                                </Button>
                            </div>
                        )}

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
                            <div className="mt-2 grid w-full min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                                {msg.products.map((p, idx) => (
                                    <div
                                        key={p.id}
                                        className="flex w-full min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-border bg-card p-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-muted/30"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (typeof window !== 'undefined') {
                                                    window.dispatchEvent(
                                                        new CustomEvent('voxcart:quick-view', { detail: { product: p } })
                                                    );
                                                }
                                            }}
                                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                                        >
                                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-slate-100 sm:h-11 sm:w-11">
                                                <img
                                                    src={p.primary_image || p.images?.[0]?.url || '/images/product-placeholder.svg'}
                                                    alt={p.name}
                                                    className="h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-medium text-foreground">
                                                    #{idx + 1} {p.name}
                                                </p>
                                                <p className="mt-0.5 font-bold text-primary">
                                                    {formatPrice(p.effective_price)}
                                                </p>
                                            </div>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={loading}
                                            onClick={() => sendMessage(`Order ${p.name}`)}
                                            className="shrink-0 cursor-pointer whitespace-nowrap rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                                        >
                                            Buy Now
                                        </button>
                                    </div>
                                ))}
                                {msg.viewAllUrl && (
                                    <Link
                                        href={msg.viewAllUrl}
                                        className="flex items-center justify-center rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                                    >
                                        Read more / View all{msg.productsTotal ? ` (${msg.productsTotal})` : ''} →
                                    </Link>
                                )}
                            </div>
                        )}

                    </div>
                ))}

                {(listening || transcript) && (
                    <div className="rounded-xl bg-indigo-50 p-3 text-xs font-medium text-indigo-700">
                        {listening ? (transcript || 'Listening...') : transcript}
                    </div>
                )}
                    </div>
                </div>

                <div className="shrink-0 border-t border-border/80 bg-card/75 p-3 backdrop-blur-md sm:px-6 sm:py-4">
                    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-2.5">
                        {/* Quick Suggestion Chips for ALL devices (mobile, tablet, PC) */}
                        <div
                            onWheel={(e) => {
                                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                                    e.currentTarget.scrollLeft += e.deltaY;
                                }
                            }}
                            className="flex w-full min-w-0 touch-pan-x items-center gap-1.5 overflow-x-auto overscroll-x-contain pb-0.5 [-webkit-overflow-scrolling:touch] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        >
                            {quickSuggestions.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <button
                                        key={item.label}
                                        type="button"
                                        disabled={loading}
                                        onClick={() => sendMessage(item.query)}
                                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-1.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-50"
                                    >
                                        <Icon className="h-3 w-3 text-primary" />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            })}
                        </div>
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
                        className={`shrink-0 touch-none select-none ${listening ? 'animate-pulse ring-2 ring-destructive/40' : ''}`}
                        disabled={!speechSupported || loading}
                        onContextMenu={(e) => e.preventDefault()}
                        onPointerDown={(e) => {
                            if (!speechSupported || loading) return;
                            e.preventDefault();
                            try {
                                e.currentTarget.setPointerCapture(e.pointerId);
                            } catch {
                                // ignore capture errors on unsupported elements
                            }
                            isPointerDownRef.current = true;
                            liveTranscriptRef.current = '';
                            setIsHoldingMic(true);
                            startListening((text) => sendMessage(text), {
                                holdToTalk: true,
                                onAudioRecorded: sendAudioMessage,
                                onInterimTranscript: (liveText) => {
                                    liveTranscriptRef.current = liveText;
                                },
                            });
                        }}
                        onPointerUp={(e) => {
                            if (!isPointerDownRef.current) return;
                            isPointerDownRef.current = false;
                            setIsHoldingMic(false);
                            try {
                                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                    e.currentTarget.releasePointerCapture(e.pointerId);
                                }
                            } catch {
                                // ignore
                            }
                            stopListening();
                        }}
                        onPointerCancel={() => {
                            if (!isPointerDownRef.current) return;
                            isPointerDownRef.current = false;
                            setIsHoldingMic(false);
                            stopListening();
                        }}
                        title={speechSupported ? 'Hold to speak, release to send' : 'Speech recognition unavailable in this browser'}
                        aria-label="Hold to speak"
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
                        readOnly={loading}
                        className="min-h-10 max-h-36 flex-1 resize-none overflow-y-auto overscroll-contain rounded-lg border border-input bg-card px-3 py-2 text-base leading-snug text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
                    />
                    <Button type="submit" size="icon" className="shrink-0" loading={loading} disabled={!inputText.trim()}>
                        {!loading && <Send className="h-4 w-4" />}
                    </Button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
