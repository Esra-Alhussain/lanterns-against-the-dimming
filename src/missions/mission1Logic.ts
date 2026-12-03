import { OIL_TARGET } from '../state/gameState';

// Mission text. Task 7 moves these into mission1.json.
export const MISSION1_TEXT = {
  title: 'Memory jars',
  scroll: 'The lantern needs 3 oil.',
  tooLittle: 'The lantern looks weak. Is there enough oil?',
  tooMuch: 'Too much! The oil is spilling.',
  reveal: {
    label: 'ITS REAL NAME',
    title: 'A variable.',
    line: 'A variable is a labeled jar that holds a value.',
    button: 'Back to the hallway',
  },
} as const;

/** How long the oil must stay at 3 before the reveal card shows. */
export const REVEAL_DELAY_MS = 1500;

export type OilPhase = 'low' | 'exact' | 'high';

export function oilPhase(oil: number): OilPhase {
  if (oil === OIL_TARGET) return 'exact';
  return oil < OIL_TARGET ? 'low' : 'high';
}

/** The hint Ember shows for the current oil, or null when the oil is right. */
export function mission1Hint(oil: number): string | null {
  switch (oilPhase(oil)) {
    case 'low':
      return MISSION1_TEXT.tooLittle;
    case 'high':
      return MISSION1_TEXT.tooMuch;
    case 'exact':
      return null;
  }
}

/** How many steps the oil is above 3 (these steps spill over the jar). */
export function spillSteps(oil: number): number {
  return Math.max(0, oil - OIL_TARGET);
}
