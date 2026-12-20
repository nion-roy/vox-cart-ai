import axios from 'axios';

export interface AdminNotificationItem {
    id: number;
    type: string;
    title: string;
    message: string;
    link: string | null;
    is_read: boolean;
    created_at: string;
}

export const adminNotificationApi = {
    async poll(): Promise<{ unread_count: number; notifications: AdminNotificationItem[] }> {
        const res = await axios.get('/admin/notifications/poll');
        return {
            unread_count: Number(res.data?.unread_count ?? 0),
            notifications: res.data?.notifications ?? [],
        };
    },

    async markRead(id: number): Promise<void> {
        await axios.post(`/admin/notifications/${id}/read`);
    },

    async markAllRead(): Promise<void> {
        await axios.post('/admin/notifications/read-all');
    },
};
