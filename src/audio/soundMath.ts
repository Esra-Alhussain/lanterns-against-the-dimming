/** Pure rules for the spooky sound. The Web Audio code in ambience.ts uses these numbers. */

/** Loudness of everything together (0 is silent). Muted is silent. Calm mode is much quieter. */
export function masterGain(muted: boolean, calm: boolean): number {
  if (muted) return 0;
  return calm ? 0.2 : 0.5;
}

/** How bright the sound is. Calm mode cuts the high, sharp part. */
export function toneCutoff(calm: boolean): number {
  return calm ? 1800 : 5000;
}

/** Seconds between two distant creaks, as a range. Calm mode has fewer. */
export function creakGap(calm: boolean): [number, number] {
  return calm ? [20, 40] : [9, 22];
}

/** Seconds between two whispers, as a range. Calm mode has fewer. */
export function whisperGap(calm: boolean): [number, number] {
  return calm ? [40, 75] : [16, 38];
}

/** How loud a creak or whisper is, compared with normal. */
export function accentGain(calm: boolean): number {
  return calm ? 0.4 : 1;
}

/** A random number between min and max. `random` is a number from 0 to 1 (Math.random). */
export function between(random: number, min: number, max: number): number {
  return min + random * (max - min);
}

/** The notes of the success chime, in Hz (C5, E5, G5), and the pause between them in seconds. */
export const CHIME_NOTES = [523.25, 659.25, 783.99];
export const CHIME_STEP = 0.14;
