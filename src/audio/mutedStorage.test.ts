import { describe, expect, it } from 'vitest';
import { loadMuted, saveMuted } from './mutedStorage';

function fakeStorage(initial?: string) {
  let value = initial;
  return {
    getItem: () => value ?? null,
    setItem: (_key: string, v: string) => {
      value = v;
    },
  };
}

describe('muted setting', () => {
  it('is off (sound on) by default', () => {
    expect(loadMuted(fakeStorage())).toBe(false);
  });

  it('remembers what the player chose', () => {
    const store = fakeStorage();
    saveMuted(true, store);
    expect(loadMuted(store)).toBe(true);
    saveMuted(false, store);
    expect(loadMuted(store)).toBe(false);
  });

  it('does not throw without storage', () => {
    expect(loadMuted(undefined)).toBe(false);
    expect(() => saveMuted(true, undefined)).not.toThrow();
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadMuted(blocked)).toBe(false);
    expect(() => saveMuted(true, blocked)).not.toThrow();
  });
});
