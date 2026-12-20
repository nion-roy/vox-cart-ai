import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { MessageCircle, MessageSquare, Mic, Phone } from 'lucide-react';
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
                        <span>{app.name}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        AI voice-first commerce in Bangla and English. Search, compare, and order naturally.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                        <a
                            href={`https://facebook.com/${supportMessenger}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Facebook"
                            title="Facebook"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10 hover:text-[#1877F2]"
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
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-[#25D366]/40 hover:bg-[#25D366]/10 hover:text-[#25D366]"
                        >
                            <MessageSquare className="h-4 w-4" />
                        </a>
                        <a
                            href={`https://m.me/${supportMessenger}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Messenger"
                            title="Messenger"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-[#0084FF]/40 hover:bg-[#0084FF]/10 hover:text-[#0084FF]"
                        >
                            <MessageCircle className="h-4 w-4" />
                        </a>
                        <a
                            href={`tel:${supportPhone}`}
                            aria-label="Call Support"
                            title={supportPhone}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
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
                                    <Link href="/login" className="hover:text-foreground">
                                        Sign In
                                    </Link>
                                </li>
                                <li>
                                    <Link href="/register" className="hover:text-foreground">
                                        Create Account
                                    </Link>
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
