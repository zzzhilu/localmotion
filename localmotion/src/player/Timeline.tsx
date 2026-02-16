import React, { useRef, useCallback } from 'react';
import { useVideoContext } from '../core/VideoContext';
import { useVideoConfig } from '../core/useVideoConfig';
import { useCurrentFrame } from '../core/useCurrentFrame';

/**
 * Timeline — Horizontal scrubber bar
 *
 * Custom-built (not a native range input) for precise control and styling.
 * Dragging directly sets currentFrame.
 */
export const Timeline: React.FC = () => {
    const { setCurrentFrame } = useVideoContext();
    const { durationInFrames } = useVideoConfig();
    const frame = useCurrentFrame();
    const trackRef = useRef<HTMLDivElement>(null);
    const isDragging = useRef(false);

    const progress = frame / (durationInFrames - 1);

    const setFrameFromPosition = useCallback(
        (clientX: number) => {
            const track = trackRef.current;
            if (!track) return;

            const rect = track.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
            const newFrame = Math.round(ratio * (durationInFrames - 1));
            setCurrentFrame(newFrame);
        },
        [durationInFrames, setCurrentFrame]
    );

    const handlePointerDown = useCallback(
        (e: React.PointerEvent) => {
            isDragging.current = true;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            setFrameFromPosition(e.clientX);
        },
        [setFrameFromPosition]
    );

    const handlePointerMove = useCallback(
        (e: React.PointerEvent) => {
            if (!isDragging.current) return;
            setFrameFromPosition(e.clientX);
        },
        [setFrameFromPosition]
    );

    const handlePointerUp = useCallback(() => {
        isDragging.current = false;
    }, []);

    // Generate frame markers (every 10th frame)
    const markers: number[] = [];
    for (let i = 0; i < durationInFrames; i += Math.max(1, Math.floor(durationInFrames / 30))) {
        markers.push(i);
    }

    return (
        <div className="px-4 py-2">
            {/* Frame markers */}
            <div className="relative h-4 mb-1 select-none">
                {markers.map((m) => {
                    const pos = (m / (durationInFrames - 1)) * 100;
                    return (
                        <span
                            key={m}
                            className="absolute text-[9px] text-white/30 font-mono -translate-x-1/2"
                            style={{ left: `${pos}%` }}
                        >
                            {m}
                        </span>
                    );
                })}
            </div>

            {/* Track */}
            <div
                ref={trackRef}
                className="relative h-6 cursor-pointer group"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
            >
                {/* Background track */}
                <div className="absolute top-1/2 -translate-y-1/2 left-0 right-0 h-1.5 rounded-full bg-white/10 group-hover:bg-white/15" />

                {/* Filled portion */}
                <div
                    className="absolute top-1/2 -translate-y-1/2 left-0 h-1.5 rounded-full"
                    style={{
                        width: `${progress * 100}%`,
                        background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                    }}
                />

                {/* Playhead */}
                <div
                    className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full border-2 border-white bg-white/90 shadow-lg shadow-black/30 -translate-x-1/2 group-hover:scale-125"
                    style={{
                        left: `${progress * 100}%`,
                    }}
                />
            </div>
        </div>
    );
};
