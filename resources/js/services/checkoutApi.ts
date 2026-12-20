import axios from 'axios';
import { unwrapData } from '@/services/apiClient';
import type { Order } from '@/types';

export interface PlaceOrderPayload {
    idempotency_key: string;
    customer_name: string;
    customer_email: string | null;
    customer_phone: string;
    payment_method: string;
    shipping_method_id: number;
    notes?: string;
    shipping_address: {
        recipient_name: string;
        phone: string;
        address_line_1: string;
        area?: string | null;
        district?: string | null;
        city: string;
        country: string;
    };
}

export const checkoutApi = {
    async placeOrder(payload: PlaceOrderPayload): Promise<Order> {
        const res = await axios.post('/checkout-api', payload);
        return unwrapData<Order>(res);
    },

    async initiatePayment(orderId: number, gateway: string): Promise<{ redirect_url?: string }> {
        const res = await axios.post('/api/v1/payments/initiate', {
            order_id: orderId,
            gateway,
        });
        return res.data ?? {};
    },

    async captureLead(payload: {
        customer_name?: string | null;
        customer_phone: string;
        customer_email?: string | null;
        address_line_1?: string | null;
        district?: string | null;
        city?: string | null;
    }): Promise<void> {
        await axios.post('/checkout-api/lead', payload);
    },
};
