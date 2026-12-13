export const WISHLIST_STORAGE_KEY = 'voxcart_wishlist';
export const WISHLIST_ITEMS_KEY = 'voxcart_wishlist_items';
export const WISHLIST_EXPIRES_KEY = 'voxcart_wishlist_expires_at';
export const WISHLIST_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

export interface WishlistItem {
    id: number;
    name: string;
    slug: string;
    price: number;
    sale_price: number | null;
    primary_image?: string | null;
    category_name?: string | null;
    available_stock: number;
    default_variant_id?: number | null;
}

export function clearExpiredWishlist(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        const rawExpiry = window.localStorage.getItem(WISHLIST_EXPIRES_KEY);
        if (!rawExpiry) return false;
        const expiresAt = Number(rawExpiry);
        if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
            window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
            window.localStorage.removeItem(WISHLIST_ITEMS_KEY);
            window.localStorage.removeItem(WISHLIST_EXPIRES_KEY);
            return true;
        }
    } catch {
        return false;
    }
    return false;
}

export function readWishlistIds(): number[] {
    if (typeof window === 'undefined') return [];
    clearExpiredWishlist();
    try {
        const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((id): id is number => typeof id === 'number') : [];
    } catch {
        return [];
    }
}

export function readWishlistItems(): WishlistItem[] {
    if (typeof window === 'undefined') return [];
    clearExpiredWishlist();
    try {
        const raw = window.localStorage.getItem(WISHLIST_ITEMS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function writeWishlist(items: WishlistItem[]): void {
    if (typeof window === 'undefined') return;
    const ids = items.map((item) => item.id);
    if (items.length === 0) {
        window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
        window.localStorage.removeItem(WISHLIST_ITEMS_KEY);
        window.localStorage.removeItem(WISHLIST_EXPIRES_KEY);
    } else {
        window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(ids));
        window.localStorage.setItem(WISHLIST_ITEMS_KEY, JSON.stringify(items));
        window.localStorage.setItem(WISHLIST_EXPIRES_KEY, String(Date.now() + WISHLIST_TTL_MS));
    }
    window.dispatchEvent(new CustomEvent('voxcart:wishlist-updated', { detail: { count: ids.length } }));
}
