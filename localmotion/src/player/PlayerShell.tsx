import React, { useMemo } from 'react';
import { useVideoConfig } from '../core/useVideoConfig';
import { Timeline } from './Timeline';
import { Controls } from './Controls';

interface PlayerShellProps {
    children: React.ReactNode; // The composition/animation to display
}

/**
 * PlayerShell — Preview player layout
 *
 * Layout:
 * ┌─────────────────────────────────┐
 * │        Canvas (scaled to fit)   │
 * │                                 │
 * ├─────────────────────────────────┤
 * │  Timeline scrubber              │
 * ├─────────────────────────────────┤
 * │  Controls (play/pause/frame)    │
 * └─────────────────────────────────┘
 *
 * TailwindCSS is used ONLY for this Player UI chrome.
 */
export const PlayerShell: React.FC<PlayerShellProps> = ({ children }) => {
    const { width, height } = useVideoConfig();
    const aspectRatio = width / height;

    // Compute the scale factor to fit the canvas in the viewport
    // We leave space for the bottom controls (~120px)
    const canvasStyle = useMemo(
        () => ({
            aspectRatio: `${width} / ${height}`,
            maxWidth: '100%',
            maxHeight: 'calc(100vh - 130px)',
            width: 'auto',
            height: 'auto',
        }),
        [width, height]
    );

    return (
        <div className="h-screen w-screen flex flex-col bg-[#0a0a0a] overflow-hidden">
            {/* Canvas area */}
            <div className="flex-1 flex items-center justify-center p-4 min-h-0">
                <div
                    className="relative overflow-hidden rounded-lg shadow-2xl shadow-black/50 ring-1 ring-white/5"
                    style={canvasStyle}
                >
                    {/* Scale the composition to fit */}
                    <div
                        style={{
                            width,
                            height,
                            transform: 'scale(var(--scale-factor))',
                            transformOrigin: 'top left',
                        }}
                        ref={(el) => {
                            if (!el) return;
                            const parent = el.parentElement;
                            if (!parent) return;

                            const observer = new ResizeObserver((entries) => {
                                for (const entry of entries) {
                                    const parentW = entry.contentRect.width;
                                    const parentH = entry.contentRect.height;
                                    const scale = Math.min(parentW / width, parentH / height);
                                    el.style.setProperty('--scale-factor', String(scale));
                                    // Adjust parent to match scaled size
                                    parent.style.width = `${width * scale}px`;
                                    parent.style.height = `${height * scale}px`;
                                }
                            });
                            observer.observe(parent.parentElement!);
                        }}
                    >
                        {children}
                    </div>
                </div>
            </div>

            {/* Bottom panel */}
            <div className="shrink-0 border-t border-white/10 bg-[#111111]">
                <Timeline />
                <Controls />
            </div>
        </div>
    );
};
