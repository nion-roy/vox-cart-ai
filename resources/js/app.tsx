import '../css/app.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { ToastProvider } from '@/components/shared/ToastProvider';
import { GlobalSkeletonLoader } from '@/components/shared/GlobalSkeletonLoader';

const appName = import.meta.env.VITE_APP_NAME || 'VoxCart AI';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) => {
        const pages = import.meta.glob('./Pages/**/*.tsx', { eager: true }) as Record<
            string,
            { default: React.ComponentType<unknown> }
        >;
        const page = pages[`./Pages/${name}.tsx`];
        if (!page) {
            throw new Error(`Page not found: ./Pages/${name}.tsx`);
        }
        return page.default;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <ToastProvider>
                <GlobalSkeletonLoader />
                <App {...props} />
            </ToastProvider>
        );
    },
    progress: {
        color: '#4f46e5',
    },
});
