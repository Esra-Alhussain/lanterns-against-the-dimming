import type { GameState } from '../state/gameState';
import { LANTERN_TARGET, OIL_TARGET } from '../state/gameState';

/** normal = plain line, ok = correct (amber glow), error = linked to the current mistake (purple). */
export type LineStatus = 'normal' | 'ok' | 'error';

export interface CodeLine {
  text: string;
  status: LineStatus;
}

/** Index of the `var oil = N` line in Mission 1's code. */
export const MISSION1_OIL_LINE = 0;
/** Index of the `repeat(N) {` line in Mission 4's code once the machine is awake. */
export const MISSION4_REPEAT_LINE = 1;

/** Mission 1: one line that always shows the current oil. */
export function mission1Code(m1: GameState['m1']): CodeLine[] {
  return [
    {
      text: `var oil = ${m1.oil}`,
      status: m1.oil === OIL_TARGET ? 'ok' : 'error',
    },
  ];
}

/**
 * Mission 4. While the player makes lanterns by hand the code repeats nothing.
 * Once the machine is awake the code shows `repeat(N)` with the current dial value.
 */
export function mission4Code(m4: GameState['m4']): CodeLine[] {
  const oil: CodeLine = { text: 'var oil = 3', status: 'normal' };

  if (!m4.machineAwake) {
    return [oil, { text: 'makeLantern()', status: 'normal' }];
  }

  let repeatStatus: LineStatus = 'normal';
  if (m4.pulled !== null) repeatStatus = m4.pulled === LANTERN_TARGET ? 'ok' : 'error';

  return [
    oil,
    { text: `repeat(${m4.dial}) {`, status: repeatStatus },
    { text: '    makeLantern()', status: 'normal' },
    { text: '}', status: 'normal' },
  ];
}

export interface EndingHighlight {
  /** Index of the highlighted line in `lines`. */
  line: number;
  caption: string;
}

export interface EndingCode {
  lines: CodeLine[];
  highlights: EndingHighlight[];
}

/** The three lines of the real Android app that the player built, with their captions. */
export const ENDING_HIGHLIGHT_RULES: { match: string; caption: string }[] = [
  { match: 'var oil by remember { mutableStateOf(3) }', caption: 'you built this with jars' },
  { match: 'repeat(10) { lit++ }', caption: 'you built this with the repeat machine' },
  { match: 'var lit by remember { mutableStateOf(0) }', caption: 'the switch that remembers' },
];

/**
 * Ending: shows the real Kotlin source, with the three known lines highlighted.
 * The source text comes from `android/LanternMaker.kt`, so the screen and the file cannot differ.
 */
export function endingCode(source: string): EndingCode {
  const rawLines = source.replace(/\r\n/g, '\n').replace(/\s+$/, '').split('\n');
  const highlights: EndingHighlight[] = [];

  const lines = rawLines.map((text, index): CodeLine => {
    const rule = ENDING_HIGHLIGHT_RULES.find((r) => text.trim() === r.match);
    if (!rule) return { text, status: 'normal' };
    highlights.push({ line: index, caption: rule.caption });
    return { text, status: 'ok' };
  });

  return { lines, highlights };
}
