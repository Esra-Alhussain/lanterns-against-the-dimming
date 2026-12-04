import { describe, expect, it } from 'vitest';
import lanternMakerSource from '../../android/LanternMaker.kt?raw';
import { initialState } from '../state/gameState';
import {
  ENDING_HIGHLIGHT_RULES,
  MISSION1_OIL_LINE,
  MISSION4_REPEAT_LINE,
  endingCode,
  spellbookExcerpt,
  mission1Code,
  mission4Code,
} from './generate';

const m1 = (oil: number) => ({ ...initialState.m1, oil });
const m4 = (patch: Partial<typeof initialState.m4>) => ({ ...initialState.m4, ...patch });

describe('mission1Code', () => {
  it('shows the current oil on the first line', () => {
    expect(mission1Code(m1(2))[MISSION1_OIL_LINE].text).toBe('var oil = 2');
    expect(mission1Code(m1(5))[MISSION1_OIL_LINE].text).toBe('var oil = 5');
  });

  it('marks the line as a mistake unless oil is exactly 3', () => {
    for (const oil of [0, 1, 2, 4, 5]) expect(mission1Code(m1(oil))[0].status).toBe('error');
    expect(mission1Code(m1(3))[0].status).toBe('ok');
  });
});

describe('mission4Code', () => {
  it('has no repeat while the player makes lanterns by hand', () => {
    const lines = mission4Code(m4({ made: 2 }));
    expect(lines.map((l) => l.text)).toEqual(['var oil = 3', 'makeLantern()']);
    expect(lines.every((l) => l.status === 'normal')).toBe(true);
  });

  it('shows repeat(N) with the dial value once the machine is awake', () => {
    const lines = mission4Code(m4({ machineAwake: true, dial: 42 }));
    expect(lines.map((l) => l.text)).toEqual([
      'var oil = 3',
      'repeat(42) {',
      '    makeLantern()',
      '}',
    ]);
    expect(lines[MISSION4_REPEAT_LINE].status).toBe('normal');
  });

  it('follows the dial as it changes', () => {
    expect(mission4Code(m4({ machineAwake: true, dial: 7 }))[MISSION4_REPEAT_LINE].text).toBe('repeat(7) {');
    expect(mission4Code(m4({ machineAwake: true, dial: 8 }))[MISSION4_REPEAT_LINE].text).toBe('repeat(8) {');
  });

  it('marks repeat as a mistake after a wrong pull', () => {
    for (const pulled of [1, 50, 99, 101, 120]) {
      const lines = mission4Code(m4({ machineAwake: true, dial: pulled, pulled }));
      expect(lines[MISSION4_REPEAT_LINE].status).toBe('error');
    }
  });

  it('marks repeat as correct after pulling at exactly 100', () => {
    const lines = mission4Code(m4({ machineAwake: true, dial: 100, pulled: 100, revealed: true }));
    expect(lines[MISSION4_REPEAT_LINE].status).toBe('ok');
    expect(lines[MISSION4_REPEAT_LINE].text).toBe('repeat(100) {');
  });

  it('never marks other lines', () => {
    const lines = mission4Code(m4({ machineAwake: true, dial: 5, pulled: 5 }));
    expect(lines.filter((l) => l.status !== 'normal')).toHaveLength(1);
  });
});

describe('endingCode', () => {
  const source = [
    'fun LanternMaker() {',
    '    var oil by remember { mutableStateOf(3) }',
    '    var lit by remember { mutableStateOf(0) }',
    '    Button(onClick = { repeat(10) { lit++ } }) { Text("Light 10") }',
    '    repeat(10) { lit++ }',
    '}',
    '',
  ].join('\r\n');

  it('keeps every line of the source in order', () => {
    const { lines } = endingCode(source);
    expect(lines).toHaveLength(6);
    expect(lines[0].text).toBe('fun LanternMaker() {');
  });

  it('highlights the three known lines with their captions', () => {
    const { lines, highlights } = endingCode(source);
    expect(highlights).toEqual([
      { line: 1, caption: 'you built this with jars' },
      { line: 2, caption: 'the switch that remembers' },
      { line: 4, caption: 'you built this with the repeat machine' },
    ]);
    for (const h of highlights) expect(lines[h.line].status).toBe('ok');
    expect(lines[3].status).toBe('normal');
  });

  it('skips a caption when its line is not in the source', () => {
    const { highlights } = endingCode('var x = 1');
    expect(highlights).toEqual([]);
    expect(ENDING_HIGHLIGHT_RULES).toHaveLength(3);
  });
});

describe('spellbookExcerpt', () => {
  const file = [
    'import something',
    'fun App() {',
    '    // spellbook:start',
    '    var lit by remember { mutableStateOf(0) }',
    '    if (lit > 1) {',
    '        repeat(10) { lit++ }',
    '    }',
    '    // spellbook:end',
    '    other()',
    '}',
  ].join('\n');

  it('keeps only the lines between the markers and removes the common indent', () => {
    expect(spellbookExcerpt(file)).toBe(
      ['var lit by remember { mutableStateOf(0) }', 'if (lit > 1) {', '    repeat(10) { lit++ }', '}'].join('\n'),
    );
  });

  it('returns the whole source when there are no markers', () => {
    expect(spellbookExcerpt('a\nb')).toBe('a\nb');
  });

  it('feeds endingCode, which highlights the excerpt lines', () => {
    const { lines, highlights } = endingCode(file);
    expect(lines).toHaveLength(4);
    expect(highlights.map((h) => h.caption)).toEqual([
      'the switch that remembers',
      'you built this with the repeat machine',
    ]);
  });

  it('reads the real Kotlin file and finds all three highlighted lines', () => {
    const { highlights, lines } = endingCode(lanternMakerSource);
    expect(highlights.map((h) => h.caption).sort()).toEqual([
      'the switch that remembers',
      'you built this with jars',
      'you built this with the repeat machine',
    ]);
    expect(Math.max(...lines.map((l) => l.text.length))).toBeLessThanOrEqual(42);
  });
});
