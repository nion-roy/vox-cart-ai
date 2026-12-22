import { useEffect } from 'react';

let lockCount = 0;

function hasScrollableParent(target: EventTarget | null): boolean {
    let el = target as HTMLElement | null;
    while (el && el !== document.body && el !== document.documentElement) {
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        const overflowX = style.overflowX;
        const canScrollY = (overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight;
        const canScrollX = (overflowX === 'auto' || overflowX === 'scroll') && el.scrollWidth > el.clientWidth;
        if (canScrollY || canScrollX) {
            return true;
        }
        el = el.parentElement;
    }
    return false;
}

function preventBackgroundScroll(event: WheelEvent | TouchEvent): void {
    if (!hasScrollableParent(event.target)) {
        event.preventDefault();
    }
}

export function useLockBodyScroll(locked: boolean): void {
    useEffect(() => {
        if (!locked || typeof window === 'undefined') return;

        if (lockCount === 0) {
            window.addEventListener('wheel', preventBackgroundScroll, { passive: false });
            window.addEventListener('touchmove', preventBackgroundScroll, { passive: false });
        }
        lockCount += 1;

        return () => {
            lockCount = Math.max(0, lockCount - 1);
            if (lockCount === 0 && typeof window !== 'undefined') {
                window.removeEventListener('wheel', preventBackgroundScroll);
                window.removeEventListener('touchmove', preventBackgroundScroll);
            }
        };
    }, [locked]);
}
