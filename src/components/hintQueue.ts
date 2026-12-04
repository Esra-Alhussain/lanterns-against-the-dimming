/** A hint stays on screen for at least this long (milliseconds) before the next one replaces it. */
export const MIN_HINT_MS = 2600;

/**
 * How long to wait before showing a new hint (milliseconds).
 * `shownAt` is when the hint on screen appeared (null if there is none).
 */
export function waitBeforeShowing(shownAt: number | null, now: number, minMs: number = MIN_HINT_MS): number {
  if (shownAt === null) return 0;
  return Math.max(0, shownAt + minMs - now);
}
