/** Pure rules for the spooky sound. The Web Audio code in ambience.ts uses these numbers. */

/** Loudness of everything together (0 is silent). Muted is silent. Calm mode is much quieter. */
export function masterGain(muted: boolean, calm: boolean): number {
  if (muted) return 0;
  return calm ? 0.28 : 0.75;
}

/** How bright the sound is. Calm mode cuts the high, sharp part. */
export function toneCutoff(calm: boolean): number {
  return calm ? 1800 : 5200;
}

/** Seconds between two wooden creaks, as a range. Calm mode has fewer. */
export function creakGap(calm: boolean): [number, number] {
  return calm ? [14, 28] : [5, 12];
}

/** Seconds between two distant door slams, as a range. */
export function slamGap(calm: boolean): [number, number] {
  return calm ? [45, 90] : [18, 45];
}

/** Seconds between two whispers, as a range. */
export function whisperGap(calm: boolean): [number, number] {
  return calm ? [30, 60] : [10, 26];
}

/** Seconds between two gusts of wind, as a range. */
export const GUST_GAP: [number, number] = [3, 8];

/** How loud a creak, slam or whisper is, compared with normal. */
export function accentGain(calm: boolean): number {
  return calm ? 0.4 : 1;
}

/** Heartbeat, chain clinks and the far clock: pause between sounds, in milliseconds. */
export const HEARTBEAT_MS = 880;
export const CHAIN_CLINK_MS = 420;
export const CLOCK_TICK_MS = 1000;

/** Chains only clink in normal mode, because they only shake there. */
export function clinksAllowed(calm: boolean): boolean {
  return !calm;
}

/** A random number between min and max. `random` is a number from 0 to 1 (Math.random). */
export function between(random: number, min: number, max: number): number {
  return min + random * (max - min);
}

/** The notes of the success chime, in Hz (C5, E5, G5), and the pause between them in seconds. */
export const CHIME_NOTES = [523.25, 659.25, 783.99];
export const CHIME_STEP = 0.14;
