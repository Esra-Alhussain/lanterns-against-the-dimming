// This file only uses plain TypeScript types, so Node can run it directly.
// scripts/validate-missions.mjs imports it for the grimoire-guard hook.

export interface Failure {
  id: string;
  /** When the mistake happens, in plain words. The scene decides this in code. */
  condition: string;
  /** What Ember says. At most 15 words. {N} stands for a number. */
  hint: string;
  /** Index of the Spellbook line that turns purple for this mistake. */
  spellbookLine: number;
}

export interface Step {
  id: string;
  description: string;
  failures: Failure[];
}

export interface Reveal {
  label: string;
  title: string;
  /** One short line. At most 15 words. */
  line: string;
  button: string;
}

export interface Mission {
  id: string;
  /** Door number in the hallway, 1 to 8. */
  door: number;
  everydayName: string;
  /** The programming word the player learns at the end. */
  hiddenTerm: string;
  scroll: string;
  steps: Step[];
  reveal: Reveal;
  /** Art that must exist in public/art/ (by base name, .png or .jpg). */
  art: string[];
  /** Art that is still on its way. The game shows a placeholder, so these may be missing for now. */
  optionalArt?: string[];
}

export const MAX_WORDS = 15;

/** The message the grimoire-guard hook shows when a mission breaks a rule. */
export const GUARD_MESSAGE =
  'The Dimming cannot advance without a player mistake. This puzzle is not haunted.';

/** Words the player must not see before the name-reveal card. */
export const PROGRAMMING_WORDS = [
  'variable',
  'loop',
  'function',
  'code',
  'program',
  'programming',
  'array',
  'string',
  'integer',
  'algorithm',
  'syntax',
  'compile',
  'kotlin',
  'android',
  'debug',
  'bug',
];

/** Counts words by splitting on spaces. A {N} placeholder counts as one word. */
export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length;
}

export function isWithinWordLimit(text: string, limit: number = MAX_WORDS): boolean {
  return countWords(text) <= limit;
}

/** The first programming word found in a text, or null. */
export function findProgrammingWord(text: string, extra: string[] = []): string | null {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  const banned = new Set([...PROGRAMMING_WORDS, ...extra.map((w) => w.toLowerCase())]);
  return words.find((w) => banned.has(w)) ?? null;
}

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Checks a mission. Returns a list of problems (empty when the mission is fine).
 * `artExists` tells whether an art base name exists in public/art/.
 */
export function validateMission(mission: unknown, artExists: (name: string) => boolean): string[] {
  const errors: string[] = [];
  if (!isObject(mission)) return ['The mission is not an object.'];

  const where = isText(mission.id) ? mission.id : 'mission';
  const fail = (message: string) => errors.push(`${where}: ${message}`);

  if (!isText(mission.id)) fail('it has no id.');
  if (!Number.isInteger(mission.door) || (mission.door as number) < 1 || (mission.door as number) > 8) {
    fail('the door must be a whole number from 1 to 8.');
  }
  if (!isText(mission.everydayName)) fail('it has no everyday name.');
  if (!isText(mission.hiddenTerm)) fail('it has no hidden term.');
  if (!isText(mission.scroll)) fail('it has no scroll text.');

  const hidden = isText(mission.hiddenTerm) ? [mission.hiddenTerm] : [];
  const noJargon = (label: string, text: unknown) => {
    if (!isText(text)) return;
    const word = findProgrammingWord(text, hidden);
    if (word) fail(`${label} uses the programming word "${word}" before the reveal card.`);
  };
  noJargon('the everyday name', mission.everydayName);
  noJargon('the scroll', mission.scroll);

  // Steps and failures.
  if (!Array.isArray(mission.steps) || mission.steps.length === 0) {
    fail('it has no steps.');
  } else {
    mission.steps.forEach((step: unknown, s) => {
      if (!isObject(step)) return fail(`step ${s + 1} is not an object.`);
      const stepName = isText(step.id) ? step.id : `step ${s + 1}`;
      if (!isText(step.id)) fail(`step ${s + 1} has no id.`);
      noJargon(`step "${stepName}"`, step.description);

      if (!Array.isArray(step.failures) || step.failures.length === 0) {
        return fail(`step "${stepName}" has no failure state.`);
      }
      step.failures.forEach((failure: unknown, f) => {
        if (!isObject(failure)) return fail(`a failure in step "${stepName}" is not an object.`);
        const name = isText(failure.id) ? failure.id : `failure ${f + 1}`;
        if (!isText(failure.id)) fail(`a failure in step "${stepName}" has no id.`);
        if (!isText(failure.hint)) {
          fail(`failure "${name}" has no hint.`);
        } else {
          if (!isWithinWordLimit(failure.hint)) {
            fail(`the hint of failure "${name}" is longer than ${MAX_WORDS} words.`);
          }
          noJargon(`the hint of failure "${name}"`, failure.hint);
        }
        if (!Number.isInteger(failure.spellbookLine) || (failure.spellbookLine as number) < 0) {
          fail(`failure "${name}" has no linked Spellbook line.`);
        }
      });
    });
  }

  // Reveal card: this is where the programming word first appears.
  if (!isObject(mission.reveal)) {
    fail('it has no reveal card.');
  } else {
    for (const key of ['label', 'title', 'line', 'button'] as const) {
      if (!isText(mission.reveal[key])) fail(`the reveal card has no ${key}.`);
    }
    if (isText(mission.reveal.line) && !isWithinWordLimit(mission.reveal.line)) {
      fail(`the reveal line is longer than ${MAX_WORDS} words.`);
    }
  }

  // Art.
  if (!Array.isArray(mission.art) || mission.art.length === 0) {
    fail('it lists no art.');
  } else {
    for (const name of mission.art) {
      if (!isText(name)) fail('an art name is empty.');
      else if (!artExists(name)) fail(`the art file "${name}" is missing in public/art/.`);
    }
  }
  if (mission.optionalArt !== undefined) {
    if (!Array.isArray(mission.optionalArt) || !mission.optionalArt.every(isText)) {
      fail('optionalArt must be a list of names.');
    }
  }

  return errors;
}
