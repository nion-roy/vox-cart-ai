import axios, { type AxiosResponse } from 'axios';

export function unwrapData<T>(res: AxiosResponse<{ data?: T } | T>): T {
    const body = res.data as { data?: T } | T;
    if (body && typeof body === 'object' && 'data' in body && body.data !== undefined) {
        return body.data;
    }

    return body as T;
}

export function extractApiError(err: unknown, fallback: string): string {
    if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;
        if (typeof message === 'string' && message.trim() !== '') {
            return message;
        }
    }

    return fallback;
}
