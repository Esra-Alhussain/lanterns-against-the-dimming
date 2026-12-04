import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useGame } from '../state/GameContext';
import { ambience } from './ambience';
import { loadMuted, saveMuted } from './mutedStorage';
import './sound.css';

interface SoundApi {
  muted: boolean;
  toggleMute: () => void;
  /** The warm chime for success. */
  chime: () => void;
}

const SoundContext = createContext<SoundApi | null>(null);

/**
 * Starts the sound after the player's first click, tap or key press, and keeps it in step with
 * the mute button and Calm mode.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const { state } = useGame();
  const [muted, setMuted] = useState(() => loadMuted());

  // Browsers only allow sound after a gesture, so the first one starts it.
  useEffect(() => {
    const start = () => ambience.start();
    const events = ['pointerdown', 'keydown', 'touchstart'] as const;
    events.forEach((name) => window.addEventListener(name, start, { once: true }));
    return () => events.forEach((name) => window.removeEventListener(name, start));
  }, []);

  useEffect(() => {
    ambience.setMuted(muted);
    saveMuted(muted);
  }, [muted]);

  useEffect(() => {
    ambience.setCalm(state.calmMode);
  }, [state.calmMode]);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const chime = useCallback(() => ambience.chime(), []);
  const api = useMemo(() => ({ muted, toggleMute, chime }), [muted, toggleMute, chime]);

  return (
    <SoundContext.Provider value={api}>
      {children}
      <SoundToggle />
    </SoundContext.Provider>
  );
}

export function useSound(): SoundApi {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error('useSound must be used inside SoundProvider');
  return ctx;
}

/** The mute button, bottom-left on every screen. */
function SoundToggle() {
  const { muted, toggleMute } = useSound();
  return (
    <button
      type="button"
      className="sound-toggle"
      aria-pressed={muted}
      aria-label={muted ? 'Sound is off. Turn sound on' : 'Sound is on. Turn sound off'}
      title={muted ? 'Sound off' : 'Sound on'}
      onClick={toggleMute}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor" />
        {muted ? (
          <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
        ) : (
          <path
            d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </svg>
    </button>
  );
}
