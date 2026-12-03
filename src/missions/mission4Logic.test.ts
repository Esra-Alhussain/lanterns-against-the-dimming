import { describe, expect, it } from 'vitest';
import { initialState } from '../state/gameState';
import {
  MISSION4_TEXT,
  lanternCount,
  mission4Hint,
  onlyLanterns,
  pileSize,
  pullResult,
} from './mission4Logic';

const m4 = (patch: Partial<typeof initialState.m4>) => ({ ...initialState.m4, ...patch });
const pulledAt = (n: number) => m4({ machineAwake: true, dial: n, pulled: n });

describe('mission4Hint', () => {
  it('says nothing before the machine is awake', () => {
    expect(mission4Hint(m4({ made: 2 }))).toBeNull();
  });

  it('points to the machine once it is awake and not pulled yet', () => {
    expect(mission4Hint(m4({ made: 3, machineAwake: true }))).toBe('This will take all night… try the machine.');
  });

  it('counts the lanterns after a short pull', () => {
    expect(mission4Hint(pulledAt(50))).toBe('Only 50 lanterns. The city needs 100.');
    expect(mission4Hint(pulledAt(1))).toBe('Only 1 lantern. The city needs 100.');
  });

  it('has its own hint for exactly 99', () => {
    expect(mission4Hint(pulledAt(99))).toBe('One window is still dark. Count again?');
  });

  it('says too many for 101 to 120', () => {
    for (const n of [101, 110, 120]) {
      expect(mission4Hint(pulledAt(n))).toBe('Too many! Lanterns are piling up on the floor.');
    }
  });

  it('shows no hint on success', () => {
    expect(mission4Hint(pulledAt(100))).toBeNull();
  });

  it('keeps every hint and the reveal line within 15 words', () => {
    const texts = [
      MISSION4_TEXT.machineHint,
      MISSION4_TEXT.oneWindowDark,
      MISSION4_TEXT.tooMany,
      MISSION4_TEXT.reveal.line,
      onlyLanterns(100),
    ];
    for (const text of texts) expect(text.trim().split(/\s+/).length).toBeLessThanOrEqual(15);
  });
});

describe('pullResult', () => {
  it('classifies pulls', () => {
    expect(pullResult(m4({}))).toBe('none');
    expect(pullResult(pulledAt(40))).toBe('short');
    expect(pullResult(pulledAt(100))).toBe('exact');
    expect(pullResult(pulledAt(101))).toBe('over');
  });
});

describe('lanternCount and pileSize', () => {
  it('counts hand-made lanterns until the lever is pulled', () => {
    expect(lanternCount(m4({ made: 4 }))).toBe(4);
    expect(lanternCount(pulledAt(60))).toBe(60);
  });

  it('shows a pile only after pulling more than 100', () => {
    expect(pileSize(pulledAt(100))).toBe(0);
    expect(pileSize(pulledAt(99))).toBe(0);
    expect(pileSize(pulledAt(115))).toBe(15);
  });
});
