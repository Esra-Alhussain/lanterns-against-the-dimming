import type { GameState } from '../state/gameState';
import { LANTERN_TARGET } from '../state/gameState';

type M4 = GameState['m4'];

// Mission text. Task 7 moves these into mission4.json.
export const MISSION4_TEXT = {
  title: 'The repeat machine',
  scroll: 'The city needs 100 lanterns before midnight.',
  machineHint: 'This will take all night… try the machine.',
  oneWindowDark: 'One window is still dark. Count again?',
  tooMany: 'Too many! Lanterns are piling up on the floor.',
  reveal: {
    label: 'ITS REAL NAME',
    title: 'A loop.',
    line: "A loop does the same job again and again, so you don't have to.",
    button: 'Continue',
  },
} as const;

export function onlyLanterns(n: number): string {
  return `Only ${n} ${n === 1 ? 'lantern' : 'lanterns'}. The city needs ${LANTERN_TARGET}.`;
}

/** Number shown on the counter: the last pull if the lever was pulled, otherwise lanterns made by hand. */
export function lanternCount(m4: M4): number {
  return m4.pulled ?? m4.made;
}

export type PullResult = 'none' | 'short' | 'exact' | 'over';

export function pullResult(m4: M4): PullResult {
  if (m4.pulled === null) return 'none';
  if (m4.pulled === LANTERN_TARGET) return 'exact';
  return m4.pulled < LANTERN_TARGET ? 'short' : 'over';
}

/** The hint Ember shows, or null when there is nothing to say. */
export function mission4Hint(m4: M4): string | null {
  const pulled = m4.pulled;
  if (pulled === null) return m4.machineAwake ? MISSION4_TEXT.machineHint : null;
  if (pulled === LANTERN_TARGET) return null;
  if (pulled > LANTERN_TARGET) return MISSION4_TEXT.tooMany;
  return pulled === LANTERN_TARGET - 1 ? MISSION4_TEXT.oneWindowDark : onlyLanterns(pulled);
}

/** Lanterns lying on the floor after a pull of more than 100 (drawn as a small pile). */
export function pileSize(m4: M4): number {
  return m4.pulled !== null && m4.pulled > LANTERN_TARGET ? m4.pulled - LANTERN_TARGET : 0;
}
