import { useVideoContext } from './VideoContext';

/**
 * Returns the current frame number.
 * This is the SOLE driver for all animation state.
 * All visual output must be a pure function of this value.
 */
export function useCurrentFrame(): number {
    return useVideoContext().currentFrame;
}
