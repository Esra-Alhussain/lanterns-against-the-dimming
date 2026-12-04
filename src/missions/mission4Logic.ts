import type { GameState } from '../state/gameState';
import { LANTERN_TARGET } from '../state/gameState';
import { hintFor, mission4 } from './missionData';

type M4 = GameState['m4'];

// Mission text comes from mission4.json.
export const MISSION4_TEXT = {
  title: mission4.everydayName,
  scroll: mission4.scroll,
  machineHint: hintFor(mission4, 'by-hand'),
  oneWindowDark: hintFor(mission4, 'one-short'),
  tooMany: hintFor(mission4, 'too-many'),
  reveal: mission4.reveal,
} as const;

/** "Only {N} lanterns..." with the number filled in (and "lantern" for 1). */
export function onlyLanterns(n: number): string {
  const text = hintFor(mission4, 'short').replace('{N}', String(n));
  return n === 1 ? text.replace('lanterns', 'lantern') : text;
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
