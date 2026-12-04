import { describe, expect, it } from 'vitest';
import mission1 from './mission1.json';
import mission4 from './mission4.json';
import {
  GUARD_MESSAGE,
  countWords,
  findProgrammingWord,
  isWithinWordLimit,
  validateMission,
} from './schema';

// Names of the art files that exist in public/art/ (without the extension).
const artFiles = import.meta.glob('../../public/art/*.{png,jpg}');
const existing = new Set(Object.keys(artFiles).map((p) => p.split('/').pop()!.replace(/\.(png|jpg)$/, '')));
const artExists = (name: string) => existing.has(name);

/** A small valid mission to break one rule at a time. */
const good = () => ({
  id: 'test',
  door: 1,
  everydayName: 'Memory jars',
  hiddenTerm: 'variable',
  scroll: 'The lantern needs 3 oil.',
  steps: [
    {
      id: 'step',
      description: 'Pour the oil.',
      failures: [{ id: 'weak', condition: 'oil < 3', hint: 'The lantern looks weak.', spellbookLine: 0 }],
    },
  ],
  reveal: { label: 'ITS REAL NAME', title: 'A variable.', line: 'A jar that holds a value.', button: 'Go' },
  art: ['room-bench-dark'],
});

describe('word counting', () => {
  it('counts words and treats {N} as one word', () => {
    expect(countWords('Only {N} lanterns. The city needs 100.')).toBe(7);
    expect(countWords('  ')).toBe(0);
  });

  it('allows up to 15 words', () => {
    expect(isWithinWordLimit(Array(15).fill('word').join(' '))).toBe(true);
    expect(isWithinWordLimit(Array(16).fill('word').join(' '))).toBe(false);
  });
});

describe('findProgrammingWord', () => {
  it('finds programming words, ignoring case', () => {
    expect(findProgrammingWord('Fill the Variable.')).toBe('variable');
    expect(findProgrammingWord('Write some code.')).toBe('code');
  });

  it('finds the hidden term of the mission too', () => {
    expect(findProgrammingWord('Run the spell.', ['spell'])).toBe('spell');
  });

  it('lets everyday words through', () => {
    expect(findProgrammingWord('The repeat machine needs oil.')).toBeNull();
  });
});

describe('validateMission', () => {
  it('accepts a good mission', () => {
    expect(validateMission(good(), artExists)).toEqual([]);
  });

  it('rejects something that is not a mission', () => {
    expect(validateMission(null, artExists)).toHaveLength(1);
    expect(validateMission('mission', artExists)).toHaveLength(1);
  });

  it('rejects a step without any failure state', () => {
    const m = good();
    m.steps[0].failures = [];
    expect(validateMission(m, artExists).join(' ')).toContain('has no failure state');
  });

  it('rejects a failure without a linked Spellbook line', () => {
    const m = good() as unknown as { steps: { failures: Record<string, unknown>[] }[] };
    delete m.steps[0].failures[0].spellbookLine;
    expect(validateMission(m, artExists).join(' ')).toContain('no linked Spellbook line');
  });

  it('rejects a failure with a negative or fractional Spellbook line', () => {
    for (const line of [-1, 1.5, '0']) {
      const m = good() as unknown as { steps: { failures: Record<string, unknown>[] }[] };
      m.steps[0].failures[0].spellbookLine = line;
      expect(validateMission(m, artExists).join(' ')).toContain('no linked Spellbook line');
    }
  });

  it('rejects a hint longer than 15 words', () => {
    const m = good();
    m.steps[0].failures[0].hint = Array(16).fill('slow').join(' ');
    expect(validateMission(m, artExists).join(' ')).toContain('longer than 15 words');
  });

  it('rejects a reveal line longer than 15 words', () => {
    const m = good();
    m.reveal.line = Array(16).fill('long').join(' ');
    expect(validateMission(m, artExists).join(' ')).toContain('reveal line is longer than 15 words');
  });

  it('rejects an art file that is missing', () => {
    const m = good();
    m.art = ['room-bench-dark', 'not-a-real-picture'];
    expect(validateMission(m, artExists).join(' ')).toContain('"not-a-real-picture" is missing');
  });

  it('does not require optional art to exist', () => {
    const m = { ...good(), optionalArt: ['obj-not-delivered-yet'] };
    expect(validateMission(m, artExists)).toEqual([]);
  });

  it('rejects programming words before the reveal card', () => {
    const scroll = { ...good(), scroll: 'Fill the variable.' };
    expect(validateMission(scroll, artExists).join(' ')).toContain('"variable"');
    const hint = good();
    hint.steps[0].failures[0].hint = 'Your loop is wrong.';
    expect(validateMission({ ...hint, hiddenTerm: 'loop' }, artExists).join(' ')).toContain('"loop"');
  });

  it('allows the programming word on the reveal card', () => {
    // The reveal title says "A variable.", and the mission is still valid.
    expect(good().reveal.title).toContain('variable');
    expect(validateMission(good(), artExists)).toEqual([]);
  });

  it('rejects a missing id, a bad door and a missing reveal card', () => {
    const m = { ...good(), id: '', door: 9, reveal: undefined };
    const text = validateMission(m, artExists).join(' ');
    expect(text).toContain('no id');
    expect(text).toContain('door must be');
    expect(text).toContain('no reveal card');
  });
});

describe('the real missions', () => {
  it.each([
    ['mission1', mission1],
    ['mission4', mission4],
  ])('%s passes every rule', (_name, mission) => {
    expect(validateMission(mission, artExists), GUARD_MESSAGE).toEqual([]);
  });

  it('use the doors from the hallway', () => {
    expect(mission1.door).toBe(1);
    expect(mission4.door).toBe(4);
  });

  it('give every step at least one failure that points at a Spellbook line', () => {
    for (const mission of [mission1, mission4]) {
      for (const step of mission.steps) {
        expect(step.failures.length).toBeGreaterThan(0);
        for (const failure of step.failures) expect(Number.isInteger(failure.spellbookLine)).toBe(true);
      }
    }
  });
});
