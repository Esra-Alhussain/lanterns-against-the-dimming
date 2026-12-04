import { describe, expect, it } from 'vitest';
import { ENDING_TEXT } from './endingText';

describe('ending text', () => {
  it('uses the closing line from the plan', () => {
    expect(ENDING_TEXT.closing).toBe("You didn't read the docs. You saw the light.");
  });

  it('tells the player to tap the two buttons on the phone', () => {
    expect(ENDING_TEXT.phoneHint).toContain('Light 10');
    expect(ENDING_TEXT.phoneHint).toContain('Add oil');
    expect(ENDING_TEXT.phoneHint).toMatch(/^Tap /);
  });

  it('has no download button text any more', () => {
    expect(Object.keys(ENDING_TEXT)).toEqual(['title', 'phoneHint', 'closing']);
  });
});
