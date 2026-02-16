import React, { createContext, useContext, useState, useCallback } from 'react';

// ─── Types ───────────────────────────────────────────────
export interface VideoConfig {
    fps: number;
    durationInFrames: number;
    width: number;
    height: number;
}

export interface VideoContextValue {
    config: VideoConfig;
    currentFrame: number;
    setCurrentFrame: (frame: number) => void;
}

// ─── Default Config ──────────────────────────────────────
const DEFAULT_CONFIG: VideoConfig = {
    fps: 30,
    durationInFrames: 150,
    width: 1920,
    height: 1080,
};

// ─── Context ─────────────────────────────────────────────
const VideoCtx = createContext<VideoContextValue | null>(null);

// ─── Provider ────────────────────────────────────────────
interface VideoProviderProps {
    config?: Partial<VideoConfig>;
    initialFrame?: number;
    children: React.ReactNode;
}

export const VideoProvider: React.FC<VideoProviderProps> = ({
    config: userConfig,
    initialFrame = 0,
    children,
}) => {
    const config: VideoConfig = { ...DEFAULT_CONFIG, ...userConfig };
    const [currentFrame, setCurrentFrameRaw] = useState(initialFrame);

    const setCurrentFrame = useCallback(
        (frame: number) => {
            // Clamp frame to valid range [0, durationInFrames - 1]
            const clamped = Math.max(0, Math.min(frame, config.durationInFrames - 1));
            setCurrentFrameRaw(clamped);
        },
        [config.durationInFrames]
    );

    return (
        <VideoCtx.Provider value={{ config, currentFrame, setCurrentFrame }}>
            {children}
        </VideoCtx.Provider>
    );
};

// ─── Internal Hook (used by public hooks) ────────────────
export function useVideoContext(): VideoContextValue {
    const ctx = useContext(VideoCtx);
    if (!ctx) {
        throw new Error(
            'useVideoContext must be used inside a <VideoProvider>. ' +
            'Wrap your component tree with <VideoProvider>.'
        );
    }
    return ctx;
}
