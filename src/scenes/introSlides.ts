export interface IntroSlide {
  /** Art base name. */
  image: string;
  /** The one line shown with the picture. */
  text: string;
}

export const INTRO_SLIDES: IntroSlide[] = [
  { image: 'intro-1-city-glow', text: 'Once, the city glowed all night long.' },
  { image: 'intro-2-dimming-arrives', text: 'Then the Dimming came. It swallows every light it touches.' },
  { image: 'intro-3-last-workshop', text: 'Only one light was left: the old lantern workshop.' },
  {
    image: 'intro-4-take-the-lantern',
    text: 'Lanterns can push it back. But first, you must learn how they are made.',
  },
];

/** Each picture stays on screen for about seven seconds. */
export const SLIDE_MS = 7000;

export const TITLE = 'Lanterns Against the Dimming';
export const START_LABEL = 'Light the first lantern';
export const CALM_LABEL = 'Calm mode';
export const CALM_NOTE = 'no flashing, soft sounds';

/** The intro shows slide 0 to 3, then the title card. */
export type IntroPhase = number | 'title';

export function nextPhase(phase: IntroPhase): IntroPhase {
  if (phase === 'title') return 'title';
  return phase + 1 >= INTRO_SLIDES.length ? 'title' : phase + 1;
}
