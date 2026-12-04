import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { INTRO_SLIDES, SLIDE_MS } from '../scenes/introSlides';
import { NARRATION_MS } from './narrationData';
import {
  INTRO_CREAK_GAP,
  MIST_SLIDE,
  NARRATION_DUCK,
  WARM_SLIDE,
  introBellGap,
  introLayers,
  narrationVolume,
  pickVoiceName,
  slideDuration,
} from './introMath';

describe('introLayers', () => {
  it('has hollow wind, creaks, bells, a rumble and whispers in normal mode', () => {
    const layers = introLayers(false);
    expect(layers.hollow).toBeGreaterThan(0.5);
    expect(layers.creaks).toBe(true);
    expect(layers.bells).toBe(true);
    expect(layers.mistWhispers).toBe(true);
    expect(layers.rumble).toBe(1);
  });

  it('keeps Calm mode soft: quiet wind and bells, no creaks, no whispers', () => {
    const calm = introLayers(true);
    const normal = introLayers(false);
    expect(calm.creaks).toBe(false);
    expect(calm.mistWhispers).toBe(false);
    expect(calm.hollow).toBeLessThan(normal.hollow / 2);
    expect(calm.bellLevel).toBeLessThan(normal.bellLevel / 2);
    expect(calm.rumble).toBeLessThan(normal.rumble / 2);
    expect(calm.bells).toBe(true);
  });

  it('has fewer bells in Calm mode', () => {
    expect(introBellGap(true)[0]).toBeGreaterThan(introBellGap(false)[0]);
    expect(introBellGap(true)[1]).toBeGreaterThan(introBellGap(false)[1]);
    expect(INTRO_CREAK_GAP[1]).toBeGreaterThan(INTRO_CREAK_GAP[0]);
  });

  it('puts the mist on the second slide and the warm bell on the last', () => {
    expect(MIST_SLIDE).toBe(1);
    expect(WARM_SLIDE).toBe(INTRO_SLIDES.length - 1);
  });
});

describe('narration', () => {
  it('is quieter in Calm mode, and never full volume', () => {
    expect(narrationVolume(true)).toBeLessThan(narrationVolume(false));
    expect(narrationVolume(false)).toBeLessThan(1);
  });

  it('turns the other sounds down while the voice speaks', () => {
    expect(NARRATION_DUCK).toBeGreaterThan(0);
    expect(NARRATION_DUCK).toBeLessThan(1);
  });

  it('was made from the same words as the captions', () => {
    const script = readFileSync('scripts/make-narration.mjs', 'utf8');
    for (const slide of INTRO_SLIDES) expect(script).toContain(slide.text);
  });

  it('has a narration file for each slide', () => {
    for (let i = 1; i <= INTRO_SLIDES.length; i++) expect(existsSync(`public/audio/narration-${i}.wav`)).toBe(true);
  });

  it('has one narration file length for each intro slide', () => {
    expect(NARRATION_MS).toHaveLength(INTRO_SLIDES.length);
    for (const ms of NARRATION_MS) expect(ms).toBeGreaterThan(2000);
  });

  it('holds a slide until its narration is done, but never less than the base time', () => {
    for (let i = 0; i < INTRO_SLIDES.length; i++) {
      expect(slideDuration(i, NARRATION_MS, true, SLIDE_MS)).toBeGreaterThanOrEqual(SLIDE_MS);
      expect(slideDuration(i, NARRATION_MS, true, SLIDE_MS)).toBeGreaterThanOrEqual(NARRATION_MS[i] - 1000);
    }
  });

  it('uses the base time when nothing is spoken (muted)', () => {
    expect(slideDuration(3, NARRATION_MS, false, SLIDE_MS)).toBe(SLIDE_MS);
    expect(slideDuration(9, NARRATION_MS, true, SLIDE_MS)).toBe(SLIDE_MS);
  });
});

describe('pickVoiceName', () => {
  it('picks a deep English voice first', () => {
    const voices = [
      { name: 'Microsoft Zira Desktop', lang: 'en-US' },
      { name: 'Microsoft David Desktop', lang: 'en-US' },
      { name: 'Hans', lang: 'de-DE' },
    ];
    expect(pickVoiceName(voices)).toBe('Microsoft David Desktop');
  });

  it('falls back to any English voice, then to nothing', () => {
    expect(pickVoiceName([{ name: 'Samantha', lang: 'en-US' }])).toBe('Samantha');
    expect(pickVoiceName([{ name: 'Hans', lang: 'de-DE' }])).toBeNull();
    expect(pickVoiceName([])).toBeNull();
  });
});
