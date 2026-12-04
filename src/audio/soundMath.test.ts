import { describe, expect, it } from 'vitest';
import {
  CHIME_NOTES,
  GUST_GAP,
  accentGain,
  between,
  clinksAllowed,
  creakGap,
  masterGain,
  slamGap,
  toneCutoff,
  whisperGap,
} from './soundMath';

describe('masterGain', () => {
  it('is silent when muted', () => {
    expect(masterGain(true, false)).toBe(0);
    expect(masterGain(true, true)).toBe(0);
  });

  it('is much quieter in calm mode, and never full volume', () => {
    expect(masterGain(false, true)).toBeLessThan(masterGain(false, false) / 2);
    expect(masterGain(false, false)).toBeLessThan(1);
  });
});

describe('calm mode is softer and calmer', () => {
  it('cuts the high part of the sound', () => {
    expect(toneCutoff(true)).toBeLessThan(toneCutoff(false));
  });

  it('has fewer creaks, slams and whispers, and quieter ones', () => {
    expect(creakGap(true)[0]).toBeGreaterThan(creakGap(false)[0]);
    expect(slamGap(true)[0]).toBeGreaterThan(slamGap(false)[0]);
    expect(whisperGap(true)[0]).toBeGreaterThan(whisperGap(false)[0]);
    expect(accentGain(true)).toBeLessThan(accentGain(false));
  });

  it('has no chain clinks, because the chains do not shake', () => {
    expect(clinksAllowed(true)).toBe(false);
    expect(clinksAllowed(false)).toBe(true);
  });
});

describe('how often things happen', () => {
  it('has creaks more often than slams', () => {
    expect(creakGap(false)[1]).toBeLessThanOrEqual(slamGap(false)[0]);
  });

  it('keeps every range in the right order', () => {
    for (const [min, max] of [creakGap(false), creakGap(true), slamGap(false), slamGap(true), whisperGap(false), whisperGap(true), GUST_GAP]) {
      expect(min).toBeGreaterThan(0);
      expect(max).toBeGreaterThan(min);
    }
  });
});

describe('between', () => {
  it('maps 0 and 1 to the ends of the range', () => {
    expect(between(0, 9, 22)).toBe(9);
    expect(between(1, 9, 22)).toBe(22);
    expect(between(0.5, 10, 20)).toBe(15);
  });
});

describe('chime', () => {
  it('is a warm rising C major chord', () => {
    expect(CHIME_NOTES).toHaveLength(3);
    expect([...CHIME_NOTES].sort((a, b) => a - b)).toEqual(CHIME_NOTES);
  });
});
