import { describe, expect, it } from 'vitest';
import { INTRO_SLIDES, SLIDE_MS, TITLE, nextPhase } from './introSlides';

describe('intro slides', () => {
  it('has the four pictures and lines from the plan', () => {
    expect(INTRO_SLIDES.map((s) => s.image)).toEqual([
      'intro-1-city-glow',
      'intro-2-dimming-arrives',
      'intro-3-last-workshop',
      'intro-4-take-the-lantern',
    ]);
    expect(INTRO_SLIDES.map((s) => s.text)).toEqual([
      'Once, the city glowed all night long.',
      'Then the Dimming came. It swallows every light it touches.',
      'Only one light was left: the old lantern workshop.',
      'Lanterns can push it back. But first, you must learn how they are made.',
    ]);
  });

  it('is called Haunted Code: The Dimming on the title card', () => {
    expect(TITLE).toBe('Haunted Code: The Dimming');
  });

  it('shows each picture for about seven seconds', () => {
    expect(SLIDE_MS).toBe(7000);
  });
});

describe('nextPhase', () => {
  it('goes through the slides and then to the title card', () => {
    expect(nextPhase(0)).toBe(1);
    expect(nextPhase(2)).toBe(3);
    expect(nextPhase(3)).toBe('title');
  });

  it('stays on the title card', () => {
    expect(nextPhase('title')).toBe('title');
  });
});
