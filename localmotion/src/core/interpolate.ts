// ─── Types ───────────────────────────────────────────────
type ExtrapolateType = 'clamp' | 'extend';

interface InterpolateOptions {
    extrapolateLeft?: ExtrapolateType;
    extrapolateRight?: ExtrapolateType;
}

// ─── Helpers ─────────────────────────────────────────────

/**
 * Linear interpolation between two points.
 */
function lerp(
    input: number,
    inMin: number,
    inMax: number,
    outMin: number,
    outMax: number
): number {
    const progress = (input - inMin) / (inMax - inMin);
    return outMin + progress * (outMax - outMin);
}

// ─── Main Function ───────────────────────────────────────

/**
 * Maps an input value from one range to another using piecewise linear interpolation.
 *
 * @param input      - The input value (typically currentFrame)
 * @param inputRange - Monotonically increasing breakpoints (e.g. [0, 30, 60])
 * @param outputRange - Corresponding output values (e.g. [0, 1, 0])
 * @param options    - Extrapolation behaviour at boundaries
 *
 * @example
 * // Fade in over 30 frames
 * const opacity = interpolate(frame, [0, 30], [0, 1]);
 *
 * @example
 * // Move and return, clamped
 * const x = interpolate(frame, [0, 30, 60], [0, 500, 0], {
 *   extrapolateLeft: 'clamp',
 *   extrapolateRight: 'clamp',
 * });
 */
export function interpolate(
    input: number,
    inputRange: number[],
    outputRange: number[],
    options?: InterpolateOptions
): number {
    // ── Validation ───────────────────────────────────────
    if (inputRange.length < 2) {
        throw new Error('interpolate: inputRange must have at least 2 elements');
    }
    if (inputRange.length !== outputRange.length) {
        throw new Error('interpolate: inputRange and outputRange must have the same length');
    }
    for (let i = 1; i < inputRange.length; i++) {
        if (inputRange[i] <= inputRange[i - 1]) {
            throw new Error('interpolate: inputRange must be strictly monotonically increasing');
        }
    }

    const extrapolateLeft = options?.extrapolateLeft ?? 'clamp';
    const extrapolateRight = options?.extrapolateRight ?? 'clamp';

    // ── Left extrapolation ───────────────────────────────
    if (input < inputRange[0]) {
        if (extrapolateLeft === 'clamp') {
            return outputRange[0];
        }
        // extend: project linearly from the first segment
        return lerp(input, inputRange[0], inputRange[1], outputRange[0], outputRange[1]);
    }

    // ── Right extrapolation ──────────────────────────────
    const lastIdx = inputRange.length - 1;
    if (input > inputRange[lastIdx]) {
        if (extrapolateRight === 'clamp') {
            return outputRange[lastIdx];
        }
        // extend: project linearly from the last segment
        return lerp(
            input,
            inputRange[lastIdx - 1],
            inputRange[lastIdx],
            outputRange[lastIdx - 1],
            outputRange[lastIdx]
        );
    }

    // ── Find the segment and interpolate ─────────────────
    for (let i = 1; i < inputRange.length; i++) {
        if (input <= inputRange[i]) {
            return lerp(input, inputRange[i - 1], inputRange[i], outputRange[i - 1], outputRange[i]);
        }
    }

    // Should never reach here, but satisfy TS
    return outputRange[lastIdx];
}
