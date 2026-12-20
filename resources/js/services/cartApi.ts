import axios from 'axios';
import { unwrapData } from '@/services/apiClient';
import type { Cart } from '@/types';

export function emitCartUpdated(cart: Partial<Cart> | null | undefined, fallbackDelta?: number): void {
    if (typeof window === 'undefined') return;

    if (typeof cart?.items_count === 'number') {
        window.dispatchEvent(
            new CustomEvent('voxcart:cart-updated', { detail: { items_count: cart.items_count } })
        );
        return;
    }

    if (typeof fallbackDelta === 'number') {
        window.dispatchEvent(
            new CustomEvent('voxcart:cart-updated', { detail: { delta: fallbackDelta } })
        );
    }
}

export const cartApi = {
    async fetch(): Promise<Cart> {
        const res = await axios.get('/cart-api');
        return unwrapData<Cart>(res);
    },

    async addItem(payload: {
        product_id: number;
        product_variant_id?: number | null;
        quantity: number;
    }): Promise<Cart> {
        const res = await axios.post('/cart-api/items', payload);
        const cart = unwrapData<Cart>(res);
        emitCartUpdated(cart, payload.quantity);
        return cart;
    },

    async updateItem(itemId: number, quantity: number): Promise<Cart> {
        const res = await axios.patch(`/cart-api/items/${itemId}`, { quantity });
        const cart = unwrapData<Cart>(res);
        emitCartUpdated(cart);
        return cart;
    },

    async removeItem(itemId: number): Promise<Cart> {
        const res = await axios.delete(`/cart-api/items/${itemId}`);
        const cart = unwrapData<Cart>(res);
        emitCartUpdated(cart);
        return cart;
    },

    async applyCoupon(couponCode: string): Promise<Cart> {
        const res = await axios.post('/cart-api/coupon', { coupon_code: couponCode });
        const cart = unwrapData<Cart>(res);
        emitCartUpdated(cart);
        return cart;
    },

    async removeCoupon(): Promise<Cart> {
        const res = await axios.delete('/cart-api/coupon');
        const cart = unwrapData<Cart>(res);
        emitCartUpdated(cart);
        return cart;
    },

    async updateShipping(shippingMethodId: number): Promise<Cart> {
        const res = await axios.patch('/cart-api/shipping', { shipping_method_id: shippingMethodId });
        return unwrapData<Cart>(res);
    },
};
