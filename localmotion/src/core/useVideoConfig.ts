import { useVideoContext, type VideoConfig } from './VideoContext';

/**
 * Returns the video configuration: { fps, durationInFrames, width, height }
 */
export function useVideoConfig(): VideoConfig {
    return useVideoContext().config;
}
