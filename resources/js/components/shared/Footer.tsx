import React from 'react';
import { Link, usePage } from '@inertiajs/react';
import { Mic } from 'lucide-react';
import type { PageProps } from '@/types';

export function Footer() {
    const { app } = usePage<PageProps>().props;

    return (
        <footer className="border-t border-border bg-card print:hidden">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
                <div className="space-y-3">
                    <div className="flex items-center gap-2 font-bold text-foreground">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <Mic className="h-4 w-4" />
                        </span>
                        <span>{app.name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        AI voice-first commerce in Bangla and English. Search, compare, and order naturally.
                    </p>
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
                                className="hover:text-foreground"
                            >
                                Shopping Cart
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
                            <Link href="/login" className="hover:text-foreground">
                                Sign In
                            </Link>
                        </li>
                        <li>
                            <Link href="/register" className="hover:text-foreground">
                                Create Account
                            </Link>
                        </li>
                    </ul>
                </div>

                <div>
                    <h4 className="text-sm font-semibold text-foreground">Support</h4>
                    <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                        <li>Cash on Delivery & Online Payments</li>
                        <li>Bangla & English Voice Support</li>
                        <li>support@voxcart.ai</li>
                    </ul>
                </div>
            </div>
            <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
                &copy; {new Date().getFullYear()} {app.name}. All rights reserved.
            </div>
        </footer>
    );
}
