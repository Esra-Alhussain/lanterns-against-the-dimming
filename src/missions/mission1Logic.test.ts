import { describe, expect, it } from 'vitest';
import { MISSION1_TEXT, mission1Hint, oilPhase, spillSteps } from './mission1Logic';

describe('oilPhase', () => {
  it('is low below 3, exact at 3 and high above 3', () => {
    expect([0, 1, 2].map(oilPhase)).toEqual(['low', 'low', 'low']);
    expect(oilPhase(3)).toBe('exact');
    expect([4, 5].map(oilPhase)).toEqual(['high', 'high']);
  });
});

describe('mission1Hint', () => {
  it('asks about the oil when it is too low', () => {
    for (const oil of [0, 1, 2]) {
      expect(mission1Hint(oil)).toBe('The lantern looks weak. Is there enough oil?');
    }
  });

  it('says the oil is spilling when there is too much', () => {
    for (const oil of [4, 5]) expect(mission1Hint(oil)).toBe('Too much! The oil is spilling.');
  });

  it('has no hint at exactly 3', () => {
    expect(mission1Hint(3)).toBeNull();
  });

  it('keeps every hint and the reveal line within 15 words', () => {
    const texts = [MISSION1_TEXT.tooLittle, MISSION1_TEXT.tooMuch, MISSION1_TEXT.reveal.line];
    for (const text of texts) expect(text.trim().split(/\s+/).length).toBeLessThanOrEqual(15);
  });
});

describe('spillSteps', () => {
  it('counts only the oil above 3', () => {
    expect([0, 3, 4, 5].map(spillSteps)).toEqual([0, 0, 1, 2]);
  });
});
