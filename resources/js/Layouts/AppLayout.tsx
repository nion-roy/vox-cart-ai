import React, { useEffect, useState } from 'react';
import { Head, usePage, router } from '@inertiajs/react';
import { Mic } from 'lucide-react';
import { Header } from '@/components/shared/Header';
import { Footer } from '@/components/shared/Footer';
import { MobileBottomNav } from '@/components/shared/MobileBottomNav';
import { CartModal } from '@/components/storefront/CartModal';
import { WishlistModal } from '@/components/storefront/WishlistModal';
import { ProductQuickViewModal } from '@/components/storefront/ProductQuickViewModal';
import { TrackOrderModal } from '@/components/storefront/TrackOrderModal';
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
    const [cartOpen, setCartOpen] = useState(false);
    const [wishlistOpen, setWishlistOpen] = useState(false);
    const [trackOrderOpen, setTrackOrderOpen] = useState(false);
    const [stickyBarVisible, setStickyBarVisible] = useState(false);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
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
        const onOpenCart = () => setCartOpen(true);
        const onOpenWishlist = () => setWishlistOpen(true);
        const onOpenTrackOrder = () => setTrackOrderOpen(true);
        const onStickyBar = (event: Event) => {
            const custom = event as CustomEvent<{ visible?: boolean }>;
            setStickyBarVisible(Boolean(custom.detail?.visible));
        };
        const onMobileSearch = (event: Event) => {
            const custom = event as CustomEvent<{ open?: boolean }>;
            setMobileSearchOpen(Boolean(custom.detail?.open));
        };
        window.addEventListener('voxcart:open-voice', onOpenVoice);
        window.addEventListener('voxcart:open-cart', onOpenCart);
        window.addEventListener('voxcart:open-wishlist', onOpenWishlist);
        window.addEventListener('voxcart:open-track-order', onOpenTrackOrder);
        window.addEventListener('voxcart:sticky-bar', onStickyBar);
        window.addEventListener('voxcart:mobile-search', onMobileSearch);
        return () => {
            window.removeEventListener('voxcart:open-voice', onOpenVoice);
            window.removeEventListener('voxcart:open-cart', onOpenCart);
            window.removeEventListener('voxcart:open-wishlist', onOpenWishlist);
            window.removeEventListener('voxcart:open-track-order', onOpenTrackOrder);
            window.removeEventListener('voxcart:sticky-bar', onStickyBar);
            window.removeEventListener('voxcart:mobile-search', onMobileSearch);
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

        const timer = setTimeout(() => {
            hasAutoOpenedOnThisPageLoad = true;
            setVoiceOpen(true);
            window.sessionStorage.setItem('voxcart_voice_open', '1');
        }, 1500);

        return () => clearTimeout(timer);
    }, [voiceOpen]);

    useEffect(() => {
        if (flash.success) toast('Success', flash.success, 'success');
        if (flash.error) toast('Error', flash.error, 'error');
        if (flash.warning) toast('Notice', flash.warning, 'info');
        if (flash.info) toast('Info', flash.info, 'info');
    }, [flash.success, flash.error, flash.warning, flash.info, toast]);

    return (
        <div className="flex min-h-screen flex-col bg-background pb-16 text-foreground md:pb-0 print:bg-white print:pb-0">
            {title && <Head title={title} />}
            <Header
                onOpenVoice={() => toggleVoice(true)}
                onOpenCart={() => setCartOpen(true)}
                cartCount={liveCartCount}
            />
            <main className="flex-1">{children}</main>
            <Footer />
            <MobileBottomNav />

            {!voiceOpen && (
                <button
                    type="button"
                    onClick={() => toggleVoice(true)}
                    className={`group fixed right-4 z-40 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-primary to-indigo-600 text-primary-foreground shadow-xl shadow-primary/30 ring-4 ring-primary/15 transition-all duration-200 hover:scale-105 hover:shadow-2xl print:hidden sm:right-5 ${
                        stickyBarVisible || mobileSearchOpen ? 'bottom-36 md:bottom-5' : 'bottom-20 md:bottom-5'
                    }`}
                    title="Open Voice AI Assistant"
                    aria-label="Open Voice AI Assistant"
                >
                    <span className="absolute inset-0 animate-ping rounded-full bg-primary/25 [animation-duration:2.6s]" />
                    <Mic className="relative h-6 w-6 transition-transform group-hover:scale-110" />
                </button>
            )}

            <VoiceAssistantPanel open={voiceOpen} onClose={() => toggleVoice(false)} />
            <CartModal open={cartOpen} onClose={() => setCartOpen(false)} />
            <WishlistModal open={wishlistOpen} onClose={() => setWishlistOpen(false)} />
            <TrackOrderModal open={trackOrderOpen} onOpenChange={setTrackOrderOpen} />
            <ProductQuickViewModal />
        </div>
    );
}
