import { VideoProvider, ReadySignal } from './core';
import { PlayerShell } from './player/PlayerShell';
import { TitleSequence } from './components/TitleSequence';

/**
 * App — Dual-Mode Routing
 *
 * Reads URL search params to determine mode:
 *
 * 1. RENDER MODE (?frame=N):
 *    - Hides all Player UI
 *    - Sets currentFrame to N
 *    - Renders composition at exact video dimensions (1920×1080)
 *    - Used by Playwright for deterministic screenshots
 *
 * 2. PREVIEW MODE (no ?frame param):
 *    - Shows full Player UI (PlayerShell with Timeline + Controls)
 *    - Allows interactive playback and scrubbing
 */
export const App: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const frameParam = params.get('frame');
  const isRenderMode = frameParam !== null;

  if (isRenderMode) {
    const frame = parseInt(frameParam, 10) || 0;

    return (
      <VideoProvider initialFrame={frame}>
        <ReadySignal />
        {/* Render mode: full-size composition, no UI chrome */}
        <TitleSequence />
      </VideoProvider>
    );
  }

  // Preview mode: full Player UI
  return (
    <VideoProvider>
      <ReadySignal />
      <PlayerShell>
        <TitleSequence />
      </PlayerShell>
    </VideoProvider>
  );
};
