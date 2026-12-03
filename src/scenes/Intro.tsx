import { useCallback, useEffect, useState } from 'react';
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

/** Storybook intro: four pictures with a slow camera move, then the title card. */
export function Intro() {
  const { state, dispatch } = useGame();
  const [phase, setPhase] = useState<IntroPhase>(0);
  const [leaving, setLeaving] = useState<number | null>(null);

  const goTo = useCallback(
    (next: IntroPhase) => {
      if (typeof phase === 'number') setLeaving(phase);
      setPhase(next);
    },
    [phase],
  );

  const advance = useCallback(() => goTo(nextPhase(phase)), [goTo, phase]);
  const skip = useCallback(() => goTo('title'), [goTo]);

  // Each picture stays for about seven seconds.
  useEffect(() => {
    if (phase === 'title') return;
    const id = window.setTimeout(advance, SLIDE_MS);
    return () => window.clearTimeout(id);
  }, [phase, advance]);

  // The picture that just left keeps drifting until it has faded out.
  useEffect(() => {
    if (leaving === null) return;
    const id = window.setTimeout(() => setLeaving(null), FADE_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  // Keyboard: Enter, Space or Right arrow continue. Escape skips.
  useEffect(() => {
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
  }, [advance, skip, phase]);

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
          <p key={phase as number} className="intro-caption" aria-live="polite">
            {slide.text}
          </p>
          <ol className="intro-dots" aria-hidden="true">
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
          <label className="calm-toggle">
            <input
              type="checkbox"
              role="switch"
              checked={state.calmMode}
              onChange={() => dispatch({ type: 'toggleCalm' })}
            />
            <span className="calm-toggle__track" aria-hidden="true" />
            <span className="calm-toggle__text">
              {CALM_LABEL}
              <small>{CALM_NOTE}</small>
            </span>
          </label>
        </div>
      )}
    </div>
  );
}
