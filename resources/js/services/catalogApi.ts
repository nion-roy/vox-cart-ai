import axios from 'axios';

export const catalogApi = {
    async recordProductView(slug: string): Promise<number | null> {
        const res = await axios.post(`/products/${slug}/view`);
        const count = res.data?.views_count;
        return typeof count === 'number' ? count : null;
    },
};
