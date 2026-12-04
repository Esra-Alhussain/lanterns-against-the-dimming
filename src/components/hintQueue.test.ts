import { describe, expect, it } from 'vitest';
import { MIN_HINT_MS, waitBeforeShowing } from './hintQueue';

describe('waitBeforeShowing', () => {
  it('shows a hint at once when nothing is on screen', () => {
    expect(waitBeforeShowing(null, 5000)).toBe(0);
  });

  it('makes a new hint wait until the current one has been read', () => {
    expect(waitBeforeShowing(1000, 1500)).toBe(MIN_HINT_MS - 500);
  });

  it('shows the new hint at once when the current one is old enough', () => {
    expect(waitBeforeShowing(1000, 1000 + MIN_HINT_MS)).toBe(0);
    expect(waitBeforeShowing(1000, 99999)).toBe(0);
  });

  it('never waits a negative time', () => {
    expect(waitBeforeShowing(5000, 4000)).toBeGreaterThanOrEqual(0);
  });
});
