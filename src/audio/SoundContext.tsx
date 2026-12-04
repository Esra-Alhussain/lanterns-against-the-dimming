import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { darknessOf } from '../state/gameState';
import { useGame } from '../state/GameContext';
import { ambience } from './ambience';
import { loadMuted, saveMuted } from './mutedStorage';
import { fearFor } from './soundMath';
import './sound.css';

interface SoundApi {
  muted: boolean;
  toggleMute: () => void;
  /** The warm chime for success. */
  chime: () => void;
  /** Soft moth wings, when Ember moves. */
  flutter: () => void;
  /** A page turning, when the Spellbook changes. */
  pageFlip: () => void;
  /** Starts the sound at once (call it from a click or key press). */
  start: () => void;
  /** The intro begins, with layered hollow wind, creaks, bells and mist sounds. */
  introStart: () => void;
  /** A slide of the intro appears. */
  introSlide: (index: number) => void;
  /** The intro is over. */
  introStop: () => void;
  /** The narrator speaks (true) or stops (false): the house is turned down while it speaks. */
  setNarrating: (on: boolean) => void;
  /** A faint heartbeat while the lantern light is near a locked door. */
  setNearLockedDoor: (near: boolean) => void;
  /** Chain clinks while chains are shaking. */
  setChainsShaking: (shaking: boolean) => void;
}

const SoundContext = createContext<SoundApi | null>(null);

/**
 * Starts the sound after the player's first click, tap or key press, and keeps it in step with
 * the mute button and Calm mode.
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const { state } = useGame();
  const [muted, setMuted] = useState(() => loadMuted());

  // Browsers only allow sound after a gesture, so the first one starts it, right away.
  // Some browsers only count certain gestures, so every kind tries until the sound is running.
  useEffect(() => {
    const events = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'] as const;
    const start = () => {
      ambience.start();
      if (ambience.running) events.forEach((name) => window.removeEventListener(name, start));
    };
    events.forEach((name) => window.addEventListener(name, start));
    return () => events.forEach((name) => window.removeEventListener(name, start));
  }, []);

  useEffect(() => {
    ambience.setMuted(muted);
    saveMuted(muted);
  }, [muted]);

  useEffect(() => {
    ambience.setCalm(state.calmMode);
  }, [state.calmMode]);

  // The story rule: the house is as scary as the Darkness meter is high.
  // Every mission completed makes it calmer and warmer.
  const fear = fearFor(darknessOf(state), state.scene);
  useEffect(() => {
    ambience.setFear(fear);
  }, [fear]);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const chime = useCallback(() => ambience.chime(), []);
  const start = useCallback(() => ambience.start(), []);
  const introStart = useCallback(() => ambience.startIntro(), []);
  const introSlide = useCallback((index: number) => ambience.introSlide(index), []);
  const introStop = useCallback(() => ambience.stopIntro(), []);
  const setNarrating = useCallback((on: boolean) => ambience.setNarrating(on), []);
  const flutter = useCallback(() => ambience.flutter(), []);
  const pageFlip = useCallback(() => ambience.pageFlip(), []);
  const setNearLockedDoor = useCallback((near: boolean) => ambience.setNearLockedDoor(near), []);
  const setChainsShaking = useCallback((shaking: boolean) => ambience.setChainsShaking(shaking), []);
  const api = useMemo(
    () => ({
      muted,
      toggleMute,
      chime,
      flutter,
      pageFlip,
      setNearLockedDoor,
      setChainsShaking,
      start,
      introStart,
      introSlide,
      introStop,
      setNarrating,
    }),
    [muted, toggleMute, chime, flutter, pageFlip, setNearLockedDoor, setChainsShaking, start, introStart, introSlide, introStop, setNarrating],
  );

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
