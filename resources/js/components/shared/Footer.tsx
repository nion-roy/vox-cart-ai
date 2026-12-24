import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Mic, Phone } from 'lucide-react';
import type { PageProps } from '@/types';

export function Footer() {
    const { app, auth } = usePage<PageProps>().props;
    const supportPhone = app?.supportPhone || '+8801700000000';
    const supportWhatsapp = (app?.supportWhatsapp || '8801700000000').replace(/\D+/g, '');
    const supportMessenger = app?.supportMessenger || 'voxcart.ai';

    return (
        <footer className="border-t border-border bg-card print:hidden">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-5 lg:px-8">
                <div className="col-span-2 space-y-3 sm:space-y-4 lg:col-span-1">
                    <div className="flex items-center gap-2 font-bold text-foreground">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <Mic className="h-4 w-4" />
                        </span>
                        <span>{app?.name || 'VoxCart AI'}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        AI voice-first commerce in Bangla and English. Search, compare, and order naturally.
                    </p>
                    <div className="flex items-center gap-2.5 pt-1">
                        <a
                            href={`https://facebook.com/${supportMessenger}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Facebook"
                            title="Facebook"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#1877F2]/25 bg-[#1877F2]/10 text-[#1877F2] transition-all hover:scale-105 hover:border-[#1877F2] hover:bg-[#1877F2] hover:text-white"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
                            </svg>
                        </a>
                        <a
                            href={`https://wa.me/${supportWhatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp"
                            title="WhatsApp"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#25D366]/25 bg-[#25D366]/10 text-[#25D366] transition-all hover:scale-105 hover:border-[#25D366] hover:bg-[#25D366] hover:text-white"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.02c-.25.7-1.43 1.34-1.97 1.41-.51.07-1.15.1-1.86-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.84 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.31.39-.45.53-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.47.12.65-.07.18-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.08.13.08.73-.17 1.43z" />
                            </svg>
                        </a>
                        <a
                            href={`https://m.me/${supportMessenger}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Messenger"
                            title="Messenger"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#0084FF]/25 bg-[#0084FF]/10 text-[#0084FF] transition-all hover:scale-105 hover:border-[#0084FF] hover:bg-[#0084FF] hover:text-white"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M12 2C6.48 2 2 6.15 2 11.27c0 2.92 1.46 5.52 3.74 7.22V22l3.42-1.88c.91.25 1.86.39 2.84.39 5.52 0 10-4.15 10-9.27C22 6.15 17.52 2 12 2zm1.03 12.48l-2.55-2.72-4.98 2.72 5.47-5.81 2.61 2.72 4.92-2.72-5.47 5.81z" />
                            </svg>
                        </a>
                        <a
                            href={`tel:${supportPhone}`}
                            aria-label="Call Support"
                            title={supportPhone}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary transition-all hover:scale-105 hover:border-primary hover:bg-primary hover:text-primary-foreground"
                        >
                            <Phone className="h-4 w-4" />
                        </a>
                    </div>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-foreground">Shop</h4>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        <li>
                            <Link href="/products" className="hover:text-foreground">
                                All Products
                            </Link>
                        </li>
                        <li>
                            <Link href="/products?featured=1" className="hover:text-foreground">
                                Featured Deals
                            </Link>
                        </li>
                        <li>
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof window !== 'undefined') {
                                        window.dispatchEvent(new CustomEvent('voxcart:open-cart'));
                                    }
                                }}
                                className="cursor-pointer hover:text-foreground"
                            >
                                Shopping Cart
                            </button>
                        </li>
                        <li>
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof window !== 'undefined') {
                                        window.dispatchEvent(new CustomEvent('voxcart:open-voice'));
                                    }
                                }}
                                className="cursor-pointer hover:text-foreground"
                            >
                                Voice AI Assistant
                            </button>
                        </li>
                    </ul>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-foreground">Account</h4>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        <li>
                            <Link href="/orders" className="hover:text-foreground">
                                Order History
                            </Link>
                        </li>
                        <li>
                            <Link href="/account/addresses" className="hover:text-foreground">
                                Saved Addresses
                            </Link>
                        </li>
                        {auth?.user ? (
                            <li>
                                <Link href="/account/profile" className="hover:text-foreground">
                                    Profile &amp; Language
                                </Link>
                            </li>
                        ) : (
                            <>
                                <li>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (typeof window !== 'undefined') {
                                                window.dispatchEvent(
                                                    new CustomEvent('voxcart:open-auth', {
                                                        detail: { mode: 'login' },
                                                    })
                                                );
                                            }
                                        }}
                                        className="cursor-pointer hover:text-foreground"
                                    >
                                        Sign In
                                    </button>
                                </li>
                                <li>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (typeof window !== 'undefined') {
                                                window.dispatchEvent(
                                                    new CustomEvent('voxcart:open-auth', {
                                                        detail: { mode: 'register' },
                                                    })
                                                );
                                            }
                                        }}
                                        className="cursor-pointer hover:text-foreground"
                                    >
                                        Create Account
                                    </button>
                                </li>
                            </>
                        )}
                    </ul>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-foreground">Company</h4>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        <li>
                            <Link href="/about" className="hover:text-foreground">
                                About Us
                            </Link>
                        </li>
                        <li>
                            <Link href="/contact" className="hover:text-foreground">
                                Contact Us
                            </Link>
                        </li>
                        <li>
                            <Link href="/blog" className="hover:text-foreground">
                                Blog
                            </Link>
                        </li>
                    </ul>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-foreground">Policies</h4>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        <li>
                            <Link href="/returns-refunds" className="hover:text-foreground">
                                Returns &amp; Refunds
                            </Link>
                        </li>
                        <li>
                            <Link href="/shipping-policy" className="hover:text-foreground">
                                Shipping Policy
                            </Link>
                        </li>
                        <li>
                            <Link href="/terms" className="hover:text-foreground">
                                Terms &amp; Conditions
                            </Link>
                        </li>
                        <li>
                            <Link href="/privacy" className="hover:text-foreground">
                                Privacy Policy
                            </Link>
                        </li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
                &copy; {new Date().getFullYear()} {app.name}. All rights reserved.
            </div>
        </footer>
    );
}
