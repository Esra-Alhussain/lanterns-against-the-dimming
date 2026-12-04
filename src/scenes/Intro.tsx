import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSound } from '../audio/SoundContext';
import { NARRATION_MS } from '../audio/narrationData';
import { Narrator } from '../audio/narration';
import { slideDuration } from '../audio/introMath';
import { ArtImage } from '../components/ArtImage';
import { useGame } from '../state/GameContext';
import {
  CALM_LABEL,
  CALM_NOTE,
  INTRO_SLIDES,
  SLIDE_MS,
  START_LABEL,
  TITLE,
  nextPhase,
  type IntroPhase,
} from './introSlides';
import './intro.css';

/** How long a picture keeps drifting while the next one fades in. */
const FADE_MS = 1600;
const PANS = ['a', 'b', 'c', 'd'] as const;

/**
 * Storybook intro: a door to click first (browsers only allow sound after a click), then four
 * pictures with a slow camera move, layered spooky sound and a low voice that reads each line,
 * then the title card.
 */
export function Intro() {
  const { state, dispatch } = useGame();
  const sound = useSound();
  const [started, setStarted] = useState(false);
  const [phase, setPhase] = useState<IntroPhase>(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const narrator = useMemo(() => new Narrator(), []);

  // The latest sound settings, read when a slide begins (so a change does not restart the voice).
  const latest = useRef({ muted: sound.muted, calm: state.calmMode });
  useEffect(() => {
    latest.current = { muted: sound.muted, calm: state.calmMode };
  }, [sound.muted, state.calmMode]);

  const goTo = useCallback(
    (next: IntroPhase) => {
      if (typeof phase === 'number') setLeaving(phase);
      setPhase(next);
    },
    [phase],
  );

  const advance = useCallback(() => goTo(nextPhase(phase)), [goTo, phase]);
  const skip = useCallback(() => goTo('title'), [goTo]);

  // The first click: the sound starts, and the story begins.
  const begin = () => {
    sound.start();
    sound.introStart();
    setStarted(true);
  };

  // Each slide: its sounds, and the voice that reads it.
  const { introSlide, setNarrating } = sound;
  useEffect(() => {
    if (!started || typeof phase !== 'number') return;
    introSlide(phase);
    narrator.play(phase, {
      ...latest.current,
      onStart: () => setNarrating(true),
      onEnd: () => setNarrating(false),
    });
    return () => {
      narrator.stop();
      setNarrating(false);
    };
  }, [started, phase, narrator, introSlide, setNarrating]);

  // When the story ends, or the player leaves, the house sound takes over again.
  const { introStop } = sound;
  const storyOver = phase === 'title';
  useEffect(() => {
    if (started && storyOver) introStop();
  }, [started, storyOver, introStop]);
  useEffect(() => () => introStop(), [introStop]);

  // Each picture stays for about seven seconds, or until its narration is done.
  const spoken = !sound.muted;
  const slideMs = typeof phase === 'number' ? slideDuration(phase, NARRATION_MS, spoken, SLIDE_MS) : SLIDE_MS;
  useEffect(() => {
    if (!started || phase === 'title') return;
    const id = window.setTimeout(advance, slideMs);
    return () => window.clearTimeout(id);
  }, [started, phase, advance, slideMs]);

  // The picture that just left keeps drifting until it has faded out.
  useEffect(() => {
    if (leaving === null) return;
    const id = window.setTimeout(() => setLeaving(null), FADE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  // Keyboard: Enter, Space or Right arrow continue. Escape skips.
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('button, input, label')) return;
      if (e.key === 'Escape') skip();
      else if (phase !== 'title' && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [started, advance, skip, phase]);

  const calmSwitch = (
    <label className="calm-toggle">
      <input type="checkbox" role="switch" checked={state.calmMode} onChange={() => dispatch({ type: 'toggleCalm' })} />
      <span className="calm-toggle__track" aria-hidden="true" />
      <span className="calm-toggle__text">
        {CALM_LABEL}
        <small>{CALM_NOTE}</small>
      </span>
    </label>
  );

  // Before the first click there is no sound, so a dark door asks for one.
  if (!started) {
    return (
      <div className="intro intro--gate" data-phase="gate">
        <div className="gate">
          <h1 className="gate__title">{TITLE}</h1>
          <p className="gate__note">Best with headphones and the sound on.</p>
          <button type="button" className="start-button" onClick={begin} autoFocus>
            Enter the house
          </button>
          {calmSwitch}
        </div>
      </div>
    );
  }

  const onTitle = phase === 'title';
  const slide = typeof phase === 'number' ? INTRO_SLIDES[phase] : null;

  return (
    <div className="intro" data-phase={onTitle ? 'title' : 'story'} onClick={onTitle ? undefined : advance}>
      {INTRO_SLIDES.map((s, i) => {
        const slideState = i === phase ? 'active' : i === leaving ? 'leaving' : 'hidden';
        return (
          <div key={s.image} className="intro-slide" data-state={slideState} data-pan={PANS[i % PANS.length]}>
            <ArtImage name={s.image} fit="cover" placeholder={<div className="intro-slide__placeholder" />} />
          </div>
        );
      })}

      <div className="intro-vignette" aria-hidden="true" />
      <div className="intro-dust" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.9) % 8}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />
        ))}
      </div>
      <div className="intro-bar intro-bar--top" aria-hidden="true" />
      <div className="intro-bar intro-bar--bottom" aria-hidden="true" />

      {slide && (
        <>
          <p key={phase as number} className="intro-caption" data-mood={slide.mood} aria-live="polite">
            {slide.text}
          </p>
          <ol className="intro-dots" aria-hidden="true" style={{ ['--slide-ms' as string]: `${slideMs}ms` }}>
            {INTRO_SLIDES.map((s, i) => (
              <li key={s.image} data-state={i === phase ? 'now' : i < (phase as number) ? 'done' : 'next'} />
            ))}
          </ol>
          <p className="intro-tap">Tap to continue</p>
          <button
            type="button"
            className="intro-skip"
            onClick={(e) => {
              e.stopPropagation();
              skip();
            }}
          >
            Skip
          </button>
        </>
      )}

      {onTitle && (
        <div className="title-card">
          <h1 className="title-card__title">{TITLE}</h1>
          <button type="button" className="start-button" onClick={() => dispatch({ type: 'finishIntro' })}>
            {START_LABEL}
          </button>
          {calmSwitch}
        </div>
      )}
    </div>
  );
}
