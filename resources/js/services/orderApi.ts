import axios from 'axios';
import { unwrapData } from '@/services/apiClient';
import type { Order } from '@/types';

export const orderApi = {
    async track(orderNumber: string, phone: string): Promise<Order> {
        const res = await axios.post('/track-order', {
            order_number: orderNumber,
            phone,
        });
        return unwrapData<Order>(res);
    },
};
