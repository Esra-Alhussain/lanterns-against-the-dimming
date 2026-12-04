import { describe, expect, it } from 'vitest';
import { MAX_SWING_DEG, flickerAt, followFactor, swingFor } from './lightMotion';

describe('followFactor', () => {
  it('is 0 for no time and close to 1 for a long time', () => {
    expect(followFactor(0)).toBe(0);
    expect(followFactor(10)).toBeGreaterThan(0.99);
  });

  it('catches up the same amount whether frames are long or short', () => {
    const oneStep = 1 - followFactor(0.032);
    const twoSteps = (1 - followFactor(0.016)) ** 2;
    expect(oneStep).toBeCloseTo(twoSteps, 10);
  });

  it('follows at once when the time constant is 0', () => {
    expect(followFactor(0.016, 0)).toBe(1);
  });
});

describe('swingFor', () => {
  it('swings clockwise when moving right and back when moving left', () => {
    expect(swingFor(500)).toBeGreaterThan(0);
    expect(swingFor(-500)).toBeLessThan(0);
    expect(swingFor(0)).toBe(0);
  });

  it('never swings past the limit', () => {
    expect(swingFor(99999)).toBe(MAX_SWING_DEG);
    expect(swingFor(-99999)).toBe(-MAX_SWING_DEG);
  });
});

describe('flickerAt', () => {
  it('stays within about 6 percent of 1', () => {
    for (let t = 0; t < 20; t += 0.07) {
      expect(flickerAt(t)).toBeGreaterThan(0.93);
      expect(flickerAt(t)).toBeLessThan(1.07);
    }
  });
});
