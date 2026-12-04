/** Pure rules for the sound and the narration of the intro. */

/** The sounds of the intro, and how they change in Calm mode. */
export interface IntroLayers {
  /** The low hollow wind (0 to 1). */
  hollow: number;
  /** Creaking timbers. Not in Calm mode. */
  creaks: boolean;
  /** Distant bell chimes. */
  bells: boolean;
  /** How loud the bells are (1 = normal). */
  bellLevel: number;
  /** The rumble when the purple mist appears (1 = normal). */
  rumble: number;
  /** The whispers when the purple mist appears. Not in Calm mode. */
  mistWhispers: boolean;
}

export function introLayers(calm: boolean): IntroLayers {
  if (calm) {
    // Calm mode: soft hollow wind, very soft bells, a faint rumble. Nothing sudden.
    return { hollow: 0.3, creaks: false, bells: true, bellLevel: 0.35, rumble: 0.3, mistWhispers: false };
  }
  return { hollow: 0.85, creaks: true, bells: true, bellLevel: 1, rumble: 1, mistWhispers: true };
}

/** Seconds between two creaks of the timbers, as a range. */
export const INTRO_CREAK_GAP: [number, number] = [3.5, 7];

/** Seconds between two distant bells, as a range. Calm mode has fewer. */
export function introBellGap(calm: boolean): [number, number] {
  return calm ? [14, 24] : [8, 15];
}

/** The slide where the purple Dimming mist appears (the second picture). */
export const MIST_SLIDE = 1;

/** The last slide, where the lantern is offered. It gets a warm bell instead of a cold one. */
export const WARM_SLIDE = 3;

/** How loud the narration voice is (0 to 1). Calm mode is softer. */
export function narrationVolume(calm: boolean): number {
  return calm ? 0.45 : 0.95;
}

/** How much the other sounds are turned down while the voice speaks. */
export const NARRATION_DUCK = 0.5;

/**
 * How long a slide stays (milliseconds). It is at least `base`. While the voice is speaking, the
 * slide waits for it (the quiet echo tail at the end is allowed to run into the next picture).
 */
export function slideDuration(index: number, narrationMs: number[], narrating: boolean, base: number): number {
  const spoken = narrationMs[index];
  if (!narrating || spoken === undefined) return base;
  const TAIL_MS = 900;
  return Math.max(base, spoken - TAIL_MS);
}

/** Deep voice settings for the browser's own speech, used only if the narration files cannot play. */
export const SPEECH_FALLBACK = { pitch: 0.2, rate: 0.72 };

/** Voices that sound deep and male are chosen first. */
const DEEP_VOICE = /david|daniel|fred|alex|male|mark|guy|george|ryan|thomas/i;

export function pickVoiceName(voices: { name: string; lang: string }[]): string | null {
  const english = voices.filter((v) => /^en/i.test(v.lang));
  const deep = english.find((v) => DEEP_VOICE.test(v.name) && !/female|zira|samantha|hazel|susan/i.test(v.name));
  return (deep ?? english[0] ?? null)?.name ?? null;
}
