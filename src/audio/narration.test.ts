import { describe, expect, it } from 'vitest';
import { narrationUrl } from './narration';

describe('narrationUrl', () => {
  it('finds the files under the site base path', () => {
    expect(narrationUrl(0, '/lanterns-against-the-dimming/')).toBe('/lanterns-against-the-dimming/audio/narration-1.wav');
    expect(narrationUrl(3, '/lanterns-against-the-dimming/')).toBe('/lanterns-against-the-dimming/audio/narration-4.wav');
  });

  it('adds a missing slash to the base', () => {
    expect(narrationUrl(1, '/game')).toBe('/game/audio/narration-2.wav');
  });
});
