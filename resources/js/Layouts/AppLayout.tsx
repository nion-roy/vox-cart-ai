import React, { useEffect, useState } from 'react';
import { Head, usePage, router } from '@inertiajs/react';
import { Mic } from 'lucide-react';
import { Header } from '@/components/shared/Header';
import { Footer } from '@/components/shared/Footer';
import { useToast } from '@/components/shared/ToastProvider';
import { VoiceAssistantPanel } from '@/components/voice/VoiceAssistantPanel';
import type { PageProps } from '@/types';

interface AppLayoutProps {
    title?: string;
    children: React.ReactNode;
    cartCount?: number;
}

let hasAutoOpenedOnThisPageLoad = false;

export function AppLayout({ title, children, cartCount }: AppLayoutProps) {
    const pageProps = usePage<PageProps>().props;
    const flash = pageProps?.flash ?? {};
    const { toast } = useToast();
    const resolvedInitialCount = cartCount ?? pageProps?.cart_count ?? 0;
    const [liveCartCount, setLiveCartCount] = useState<number>(resolvedInitialCount);
    const [stickyBarVisible, setStickyBarVisible] = useState(false);
    const [voiceOpen, setVoiceOpen] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return window.sessionStorage.getItem('voxcart_voice_open') === '1';
    });

    useEffect(() => {
        setLiveCartCount(cartCount ?? pageProps?.cart_count ?? 0);
    }, [cartCount, pageProps?.cart_count]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const onCartUpdated = (event: Event) => {
            const custom = event as CustomEvent<{ items_count?: number; delta?: number }>;
            if (typeof custom.detail?.items_count === 'number') {
                setLiveCartCount(custom.detail.items_count);
            } else if (typeof custom.detail?.delta === 'number') {
                setLiveCartCount((prev) => Math.max(0, prev + (custom.detail.delta ?? 0)));
            }
        };

        window.addEventListener('voxcart:cart-updated', onCartUpdated);
        return () => window.removeEventListener('voxcart:cart-updated', onCartUpdated);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        const onOpenVoice = () => toggleVoice(true);
        const onStickyBar = (event: Event) => {
            const custom = event as CustomEvent<{ visible?: boolean }>;
            setStickyBarVisible(Boolean(custom.detail?.visible));
        };
        window.addEventListener('voxcart:open-voice', onOpenVoice);
        window.addEventListener('voxcart:sticky-bar', onStickyBar);
        return () => {
            window.removeEventListener('voxcart:open-voice', onOpenVoice);
            window.removeEventListener('voxcart:sticky-bar', onStickyBar);
        };
    }, []);

    const toggleVoice = (open: boolean) => {
        hasAutoOpenedOnThisPageLoad = true;
        setVoiceOpen(open);
        if (typeof window !== 'undefined') {
            window.sessionStorage.setItem('voxcart_voice_open', open ? '1' : '0');
        }
    };

    useEffect(() => {
        if (typeof window === 'undefined' || hasAutoOpenedOnThisPageLoad || voiceOpen) return;
        if (window.sessionStorage.getItem('voxcart_voice_open') === '0') return;

        const timer = setTimeout(() => {
            hasAutoOpenedOnThisPageLoad = true;
            setVoiceOpen(true);
            window.sessionStorage.setItem('voxcart_voice_open', '1');
        }, 2500);

        return () => clearTimeout(timer);
    }, [voiceOpen]);

    useEffect(() => {
        if (flash.success) toast('Success', flash.success, 'success');
        if (flash.error) toast('Error', flash.error, 'error');
        if (flash.warning) toast('Notice', flash.warning, 'info');
        if (flash.info) toast('Info', flash.info, 'info');
    }, [flash.success, flash.error, flash.warning, flash.info, toast]);

    return (
        <div className="flex min-h-screen flex-col bg-background text-foreground print:bg-white">
            {title && <Head title={title} />}
            <Header
                onOpenVoice={() => toggleVoice(true)}
                onOpenCart={() => router.visit('/cart')}
                cartCount={liveCartCount}
            />
            <main className="flex-1">{children}</main>
            <Footer />

            {!voiceOpen && (
                <button
                    type="button"
                    onClick={() => toggleVoice(true)}
                    className={`fixed right-4 z-40 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:bg-primary/90 print:hidden sm:right-5 ${
                        stickyBarVisible ? 'bottom-20 md:bottom-5' : 'bottom-5'
                    }`}
                    aria-label="Open Voice AI Assistant"
                >
                    <Mic className="h-6 w-6" />
                </button>
            )}

            <VoiceAssistantPanel open={voiceOpen} onClose={() => toggleVoice(false)} />
        </div>
    );
}
