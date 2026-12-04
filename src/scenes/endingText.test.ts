import { describe, expect, it } from 'vitest';
import { ANDROID_PROJECT_URL, ENDING_TEXT } from './endingText';

describe('ending text', () => {
  it('uses the closing line and button from the plan', () => {
    expect(ENDING_TEXT.closing).toBe("You didn't read the docs. You saw the light.");
    expect(ENDING_TEXT.androidButton).toBe('Get the real Android project');
  });

  it('links to the android folder of this repo', () => {
    expect(ANDROID_PROJECT_URL).toMatch(/^https:\/\/github\.com\/.+\/lanterns-against-the-dimming\/tree\/main\/android$/);
  });
});
