import { describe, expect, it } from 'vitest';
import { gameReducer, initialState } from './gameState';
import { STORAGE_KEY, loadState, parseSave, saveState } from './storage';

function fakeStorage(initial?: string) {
  let value = initial;
  return {
    getItem: (key: string) => (key === STORAGE_KEY ? (value ?? null) : null),
    setItem: (key: string, v: string) => {
      if (key === STORAGE_KEY) value = v;
    },
    read: () => value,
  };
}

describe('storage', () => {
  it('saves and loads the same state', () => {
    const state = gameReducer(initialState, { type: 'toggleCalm' });
    const store = fakeStorage();
    saveState(state, store);
    expect(loadState(store)).toEqual(state);
  });

  it('starts fresh when nothing is saved', () => {
    expect(loadState(fakeStorage())).toEqual(initialState);
  });

  it('falls back to defaults for broken JSON', () => {
    expect(loadState(fakeStorage('{not json'))).toEqual(initialState);
  });

  it('falls back to defaults for data with the wrong shape', () => {
    expect(loadState(fakeStorage(JSON.stringify({ scene: 'nowhere' })))).toEqual(initialState);
    expect(loadState(fakeStorage('42'))).toEqual(initialState);
    expect(loadState(fakeStorage('null'))).toEqual(initialState);
  });

  it('rejects out-of-range values', () => {
    const bad = { ...initialState, m1: { oil: 99, revealed: false } };
    expect(parseSave(bad)).toBeNull();
  });

  it('rejects saves that skip the mission order', () => {
    expect(parseSave({ ...initialState, completed: { m1: false, m4: true } })).toBeNull();
    expect(parseSave({ ...initialState, scene: 'mission4' })).toBeNull();
    expect(parseSave({ ...initialState, scene: 'ending' })).toBeNull();
  });

  it('does not throw when storage is missing or blocked', () => {
    expect(loadState(undefined)).toBeDefined();
    expect(() => saveState(initialState, undefined)).not.toThrow();
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadState(blocked)).toEqual(initialState);
    expect(() => saveState(initialState, blocked)).not.toThrow();
  });
});
