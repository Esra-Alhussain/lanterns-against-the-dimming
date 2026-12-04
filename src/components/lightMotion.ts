/** Pure helpers for how the lantern follows the pointer. */

/** Seconds the lantern takes to catch up with the pointer (smaller = snappier). */
export const FOLLOW_SECONDS = 0.11;
/** Seconds the swing of the lantern takes to settle. */
export const SWING_SECONDS = 0.12;
/** Most the lantern swings, in degrees. */
export const MAX_SWING_DEG = 16;

/** How far to move toward the target in one frame of `dt` seconds (0 to 1). Frame-rate independent. */
export function followFactor(dt: number, seconds: number = FOLLOW_SECONDS): number {
  if (seconds <= 0) return 1;
  return 1 - Math.exp(-dt / seconds);
}

/** Swing angle in degrees for a sideways speed in pixels per second. Moving right swings clockwise. */
export function swingFor(speedX: number): number {
  const deg = speedX * 0.012;
  return Math.max(-MAX_SWING_DEG, Math.min(MAX_SWING_DEG, deg));
}

/** A small, steady wobble (about +-6 percent) that makes the light look like a candle. */
export function flickerAt(seconds: number): number {
  return (
    1 + 0.03 * Math.sin(seconds * 11) + 0.02 * Math.sin(seconds * 23 + 1) + 0.012 * Math.sin(seconds * 41 + 2)
  );
}
