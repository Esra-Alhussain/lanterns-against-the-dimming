import { describe, expect, it } from 'vitest';
import {
  CHIME_NOTES,
  accentGain,
  between,
  creakGap,
  masterGain,
  toneCutoff,
  whisperGap,
} from './soundMath';

describe('masterGain', () => {
  it('is silent when muted', () => {
    expect(masterGain(true, false)).toBe(0);
    expect(masterGain(true, true)).toBe(0);
  });

  it('is much quieter in calm mode', () => {
    expect(masterGain(false, true)).toBeLessThan(masterGain(false, false) / 2);
    expect(masterGain(false, false)).toBeLessThan(1);
  });
});

describe('calm mode is softer and calmer', () => {
  it('cuts the high part of the sound', () => {
    expect(toneCutoff(true)).toBeLessThan(toneCutoff(false));
  });

  it('has fewer creaks and whispers, and quieter ones', () => {
    expect(creakGap(true)[0]).toBeGreaterThan(creakGap(false)[0]);
    expect(whisperGap(true)[0]).toBeGreaterThan(whisperGap(false)[0]);
    expect(accentGain(true)).toBeLessThan(accentGain(false));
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
