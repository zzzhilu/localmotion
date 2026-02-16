import { useEffect } from 'react';
import { useCurrentFrame } from './useCurrentFrame';

// Extend Window to include our ready flag
declare global {
    interface Window {
        __LOCALMOTION_READY__: boolean;
    }
}

/**
 * ReadySignal component — Asset Readiness Lock
 *
 * Responsibilities:
 * 1. On every frame change, set window.__LOCALMOTION_READY__ = false
 * 2. Wait for all fonts and images to finish loading
 * 3. Set window.__LOCALMOTION_READY__ = true
 *
 * Playwright polls this flag before taking a screenshot,
 * ensuring deterministic captures with all assets loaded.
 */
export const ReadySignal: React.FC = () => {
    const frame = useCurrentFrame();

    useEffect(() => {
        // Mark as not ready on every frame change
        window.__LOCALMOTION_READY__ = false;

        let cancelled = false;

        const waitForAssets = async () => {
            try {
                // 1. Wait for all fonts to finish loading
                await document.fonts.ready;

                // 2. Wait for all <img> elements to be fully loaded
                const images = Array.from(document.querySelectorAll('img'));
                await Promise.all(
                    images.map(
                        (img) =>
                            new Promise<void>((resolve) => {
                                if (img.complete && img.naturalWidth > 0) {
                                    resolve();
                                } else {
                                    img.addEventListener('load', () => resolve(), { once: true });
                                    img.addEventListener('error', () => resolve(), { once: true });
                                }
                            })
                    )
                );

                // 3. Allow one more frame for React to flush paint
                await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

                // 4. Mark ready (if this effect hasn't been cleaned up)
                if (!cancelled) {
                    window.__LOCALMOTION_READY__ = true;
                }
            } catch {
                // Even on error, mark as ready so Playwright doesn't hang forever
                if (!cancelled) {
                    window.__LOCALMOTION_READY__ = true;
                }
            }
        };

        waitForAssets();

        return () => {
            cancelled = true;
        };
    }, [frame]);

    // This component renders nothing — it's purely side-effect driven
    return null;
};
