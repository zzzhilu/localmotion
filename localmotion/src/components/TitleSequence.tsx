import { useCurrentFrame } from '../core/useCurrentFrame';
import { useVideoConfig } from '../core/useVideoConfig';
import { interpolate } from '../core/interpolate';

/**
 * TitleSequence — Test animation component
 *
 * A gradient box that over frames 0–60:
 *   • Fades in (opacity 0→1 over frames 0–30)
 *   • Moves right (translateX 0→500 over frames 0–60)
 *   • Rotates (0→360° over frames 0–60)
 *
 * A title text that fades in and slides up (frames 20–50)
 *
 * ALL animations are 100% driven by currentFrame + interpolate.
 * ZERO CSS transitions, animations, or keyframes.
 */
export const TitleSequence: React.FC = () => {
    const frame = useCurrentFrame();
    const { width, height } = useVideoConfig();

    // ─── Box animations ───────────────────────────────────
    const boxOpacity = interpolate(frame, [0, 30], [0, 1], {
        extrapolateRight: 'clamp',
    });

    const boxTranslateX = interpolate(frame, [0, 60], [-200, 500], {
        extrapolateRight: 'clamp',
    });

    const boxRotation = interpolate(frame, [0, 60], [0, 360], {
        extrapolateRight: 'clamp',
    });

    const boxScale = interpolate(frame, [0, 30, 60], [0.5, 1.2, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    // ─── Title text animations ────────────────────────────
    const titleOpacity = interpolate(frame, [20, 50], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    const titleTranslateY = interpolate(frame, [20, 50], [40, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    // ─── Subtitle animations ─────────────────────────────
    const subtitleOpacity = interpolate(frame, [40, 70], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    const subtitleTranslateY = interpolate(frame, [40, 70], [30, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    // ─── Background glow ─────────────────────────────────
    const glowOpacity = interpolate(frame, [0, 60, 90], [0, 0.6, 0.3], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    return (
        <div
            style={{
                width,
                height,
                background: '#0a0a0a',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
                overflow: 'hidden',
                fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
            }}
        >
            {/* Background glow effect */}
            <div
                style={{
                    position: 'absolute',
                    width: 600,
                    height: 600,
                    borderRadius: '50%',
                    background:
                        'radial-gradient(circle, rgba(102,126,234,0.4) 0%, rgba(118,75,162,0) 70%)',
                    opacity: glowOpacity,
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    pointerEvents: 'none',
                }}
            />

            {/* Animated gradient box */}
            <div
                style={{
                    width: 120,
                    height: 120,
                    borderRadius: 20,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    opacity: boxOpacity,
                    transform: `translateX(${boxTranslateX}px) rotate(${boxRotation}deg) scale(${boxScale})`,
                    boxShadow: `0 0 ${30 * boxOpacity}px rgba(102,126,234,${0.5 * boxOpacity})`,
                }}
            />

            {/* Title text */}
            <div
                style={{
                    marginTop: 48,
                    fontSize: 56,
                    fontWeight: 700,
                    color: '#ffffff',
                    opacity: titleOpacity,
                    transform: `translateY(${titleTranslateY}px)`,
                    letterSpacing: '-0.02em',
                }}
            >
                LocalMotion
            </div>

            {/* Subtitle */}
            <div
                style={{
                    marginTop: 12,
                    fontSize: 22,
                    fontWeight: 400,
                    color: 'rgba(255,255,255,0.6)',
                    opacity: subtitleOpacity,
                    transform: `translateY(${subtitleTranslateY}px)`,
                    letterSpacing: '0.08em',
                }}
            >
                Video as Code
            </div>
        </div>
    );
};
