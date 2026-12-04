/** Pure rules for the haunted sound. The Web Audio code uses these numbers. */

/** Every sound that happens "now and then". */
export type AccentKind =
  | 'farCreak' // a creak far away in the house
  | 'behind' // floorboards creaking right behind the player
  | 'whisper' // whispers moving from left to right
  | 'moan' // a ghostly voice far down the corridor
  | 'breath' // breathing close to one ear, then the other
  | 'musicBox' // a distant, detuned music box that stops mid-note
  | 'steps' // slow footsteps that approach, then stop
  | 'chains' // chains dragging across the floor
  | 'farSlam' // a door slamming far away
  | 'closeSlam' // a door slamming much closer
  | 'sting'; // total silence, then a sharp dissonant string

/**
 * How scared the house sounds: 1 is the scariest, 0 is calm and warm.
 * It follows the Darkness meter: 100% = 1, 75% = 0.62, 50% = 0.3.
 * In the ending the city is lit, so the house is nearly calm.
 */
export function fearFor(darkness: number, scene?: string): number {
  if (scene === 'ending') return 0.12;
  if (darkness >= 100) return 1;
  if (darkness >= 75) return 0.62 + ((darkness - 75) / 25) * 0.38;
  if (darkness >= 50) return 0.3 + ((darkness - 50) / 25) * 0.32;
  return Math.max(0.1, (darkness / 50) * 0.3);
}

/** The lowest fear at which each sound can happen. Milder sounds stay longer; scares go first. */
export const MIN_FEAR: Record<AccentKind, number> = {
  farCreak: 0.2,
  whisper: 0.25,
  moan: 0.35,
  musicBox: 0.4,
  breath: 0.45,
  behind: 0.3,
  steps: 0.5,
  chains: 0.5,
  farSlam: 0.25,
  closeSlam: 0.6,
  sting: 0.6,
};

/** Calm mode has no "now and then" sounds at all. */
export function accentAllowed(kind: AccentKind, fear: number, calm: boolean): boolean {
  return !calm && fear >= MIN_FEAR[kind];
}

/** Seconds between two sounds of a kind, at full fear. */
const BASE_GAP: Record<AccentKind, [number, number]> = {
  farCreak: [5, 12],
  behind: [9, 20],
  whisper: [13, 30],
  moan: [22, 48],
  breath: [20, 44],
  musicBox: [60, 120],
  steps: [30, 62],
  chains: [34, 72],
  farSlam: [20, 48],
  closeSlam: [55, 105],
  sting: [60, 115],
};

/** The pause range for a kind. The calmer the house, the longer the pauses. */
export function gapFor(kind: AccentKind, fear: number): [number, number] {
  const [min, max] = BASE_GAP[kind];
  const stretch = 1 / (0.35 + 0.65 * Math.min(1, Math.max(0, fear)));
  return [min * stretch, max * stretch];
}

/** How loud the sounds are, compared with full fear (0.35 to 1). */
export function levelFor(fear: number): number {
  return 0.35 + 0.65 * Math.min(1, Math.max(0, fear));
}

export interface AtmosphereLevels {
  /** The deep rumble that pulses like breathing. */
  sub: number;
  /** The dissonant drone cluster. */
  cluster: number;
  /** The eerie whistling of wind through cracks. */
  whistle: number;
  /** The wind rush. */
  wind: number;
  /** The plain gentle drone. */
  drone: number;
  /** A soft warm chord that grows as the house calms down. */
  warm: number;
  /** The far ticking clock. */
  clock: number;
}

/**
 * How loud each part of the atmosphere is.
 * Calm mode keeps only soft wind and a gentle drone.
 */
export function atmosphereFor(fear: number, calm: boolean): AtmosphereLevels {
  if (calm) return { sub: 0, cluster: 0, whistle: 0, wind: 0.5, drone: 0.7, warm: 0, clock: 0 };
  const f = Math.min(1, Math.max(0, fear));
  return {
    sub: 0.12 + 0.88 * f,
    cluster: f * f,
    whistle: 0.1 + 0.9 * f,
    wind: 0.55 + 0.45 * f,
    drone: 0.7,
    warm: (1 - f) * (1 - f),
    clock: 0.5 + 0.5 * f,
  };
}

/** Loudness of everything together (0 is silent). Muted is silent. Calm mode is much quieter. */
export function masterGain(muted: boolean, calm: boolean): number {
  if (muted) return 0;
  return calm ? 0.3 : 0.7;
}

/** How bright the sound is. Calm mode cuts the high, sharp part. */
export function toneCutoff(calm: boolean): number {
  return calm ? 1800 : 6500;
}

/** Seconds between two gusts of wind, as a range. */
export const GUST_GAP: [number, number] = [3, 8];

/** Heartbeat, chain clinks and the far clock: pause between sounds, in milliseconds. */
export const HEARTBEAT_MS = 880;
export const CHAIN_CLINK_MS = 420;
export const CLOCK_TICK_MS = 1000;

/** Chains only clink in normal mode, because they only shake there. */
export function clinksAllowed(calm: boolean): boolean {
  return !calm;
}

/** How long the scary sounds stay away after a success (seconds). */
export const RELIEF_SECONDS = 9;

/** How long the house is totally silent before a sting (seconds, as a range). */
export const SILENCE_SECONDS: [number, number] = [2.4, 4];

/** A random number between min and max. `random` is a number from 0 to 1 (Math.random). */
export function between(random: number, min: number, max: number): number {
  return min + random * (max - min);
}

/** The notes of the success chime, in Hz (C5, E5, G5), and the pause between them in seconds. */
export const CHIME_NOTES = [523.25, 659.25, 783.99];
export const CHIME_STEP = 0.14;

/** A semitone up or down: the ratio between two notes. */
export function semitones(n: number): number {
  return Math.pow(2, n / 12);
}

/**
 * The notes of the music box lullaby, in semitones above A4 (A minor, a little sad).
 * It is a short phrase that the music box starts and never finishes.
 */
export const MUSIC_BOX_PHRASE = [7, 3, 5, 7, 12, 10, 7, 3, 5, 7, 5, 3, 0];

/** Dissonant clusters for the string sting, in semitones above the root: a minor second, a tritone, a major seventh. */
export const STING_CLUSTER = [0, 1, 6, 11, 13];
