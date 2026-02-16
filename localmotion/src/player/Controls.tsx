import React, { useRef, useCallback, useEffect, useState } from 'react';
import { useVideoContext } from '../core/VideoContext';
import { useVideoConfig } from '../core/useVideoConfig';
import { useCurrentFrame } from '../core/useCurrentFrame';

interface ControlsProps {
    children?: React.ReactNode;
}

/**
 * Controls — Play/Pause, frame display, and playback logic
 *
 * Uses requestAnimationFrame to increment currentFrame at the configured FPS.
 * DOES NOT use setInterval or setTimeout (determinism guardrail).
 */
export const Controls: React.FC<ControlsProps> = () => {
    const { config, setCurrentFrame } = useVideoContext();
    const { fps, durationInFrames } = useVideoConfig();
    const frame = useCurrentFrame();

    const [isPlaying, setIsPlaying] = useState(false);
    const rafIdRef = useRef<number | null>(null);
    const lastTimeRef = useRef<number | null>(null);
    const frameRef = useRef(frame);

    // Keep frameRef in sync with external frame changes (e.g. timeline scrub)
    useEffect(() => {
        frameRef.current = frame;
    }, [frame]);

    const tick = useCallback(
        (timestamp: number) => {
            if (lastTimeRef.current === null) {
                lastTimeRef.current = timestamp;
            }

            const elapsed = timestamp - lastTimeRef.current;
            const frameDuration = 1000 / fps;

            if (elapsed >= frameDuration) {
                const framesToAdvance = Math.floor(elapsed / frameDuration);
                const nextFrame = frameRef.current + framesToAdvance;

                if (nextFrame >= durationInFrames) {
                    // Reached the end — stop playback
                    setCurrentFrame(durationInFrames - 1);
                    setIsPlaying(false);
                    lastTimeRef.current = null;
                    return;
                }

                frameRef.current = nextFrame;
                setCurrentFrame(nextFrame);
                lastTimeRef.current = timestamp - (elapsed % frameDuration);
            }

            rafIdRef.current = requestAnimationFrame(tick);
        },
        [fps, durationInFrames, setCurrentFrame]
    );

    // Start/stop the animation loop
    useEffect(() => {
        if (isPlaying) {
            lastTimeRef.current = null;
            rafIdRef.current = requestAnimationFrame(tick);
        } else {
            if (rafIdRef.current !== null) {
                cancelAnimationFrame(rafIdRef.current);
                rafIdRef.current = null;
            }
        }

        return () => {
            if (rafIdRef.current !== null) {
                cancelAnimationFrame(rafIdRef.current);
            }
        };
    }, [isPlaying, tick]);

    const handlePlayPause = () => {
        if (frame >= durationInFrames - 1) {
            // If at the end, restart from beginning
            setCurrentFrame(0);
            frameRef.current = 0;
        }
        setIsPlaying((prev) => !prev);
    };

    const handleStepBack = () => {
        setIsPlaying(false);
        setCurrentFrame(Math.max(0, frame - 1));
    };

    const handleStepForward = () => {
        setIsPlaying(false);
        setCurrentFrame(Math.min(durationInFrames - 1, frame + 1));
    };

    const handleGoToStart = () => {
        setIsPlaying(false);
        setCurrentFrame(0);
    };

    const handleGoToEnd = () => {
        setIsPlaying(false);
        setCurrentFrame(durationInFrames - 1);
    };

    // Format time as mm:ss:ff
    const totalSeconds = frame / fps;
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const frames = frame % fps;
    const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;

    return (
        <div className="flex items-center gap-3 px-4 py-2">
            {/* Transport controls */}
            <div className="flex items-center gap-1">
                <button
                    onClick={handleGoToStart}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white"
                    title="Go to start"
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
                    </svg>
                </button>

                <button
                    onClick={handleStepBack}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white"
                    title="Step back 1 frame"
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" transform="scale(-1,1) translate(-24,0)" />
                    </svg>
                </button>

                <button
                    onClick={handlePlayPause}
                    className="w-10 h-10 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white"
                    title={isPlaying ? 'Pause' : 'Play'}
                >
                    {isPlaying ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                    ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>

                <button
                    onClick={handleStepForward}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white"
                    title="Step forward 1 frame"
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                    </svg>
                </button>

                <button
                    onClick={handleGoToEnd}
                    className="w-8 h-8 flex items-center justify-center rounded hover:bg-white/10 text-white/70 hover:text-white"
                    title="Go to end"
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                    </svg>
                </button>
            </div>

            {/* Frame & time display */}
            <div className="flex items-center gap-4 ml-4 font-mono text-sm">
                <span className="text-white/90 tabular-nums">
                    <span className="text-white font-medium">{frame}</span>
                    <span className="text-white/40"> / {durationInFrames}</span>
                </span>
                <span className="text-white/40">|</span>
                <span className="text-white/60 tabular-nums">{timeDisplay}</span>
                <span className="text-white/40">|</span>
                <span className="text-white/40 text-xs">{fps} fps</span>
                <span className="text-white/40">|</span>
                <span className="text-white/40 text-xs">{config.width}×{config.height}</span>
            </div>
        </div>
    );
};
