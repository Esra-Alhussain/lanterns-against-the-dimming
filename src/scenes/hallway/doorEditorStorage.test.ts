import { describe, expect, it } from 'vitest';
import { DOORS } from '../hallwayDoors';
import { loadEditedDoors, saveEditedDoors } from './doorEditorStorage';

function fakeStorage(initial?: string) {
  let value = initial;
  return {
    getItem: () => value ?? null,
    setItem: (_key: string, v: string) => {
      value = v;
    },
  };
}

describe('door editor storage', () => {
  it('gives the built-in doors when nothing is saved', () => {
    expect(loadEditedDoors(fakeStorage())).toBe(DOORS);
  });

  it('saves and loads moved doors', () => {
    const store = fakeStorage();
    const moved = DOORS.map((d) => (d.number === 2 ? { ...d, badge: [12.3, 45.6] as [number, number] } : d));
    saveEditedDoors(moved, store);
    expect(loadEditedDoors(store)[1].badge).toEqual([12.3, 45.6]);
    expect(loadEditedDoors(store)[0]).toEqual(DOORS[0]);
  });

  it('ignores broken data', () => {
    expect(loadEditedDoors(fakeStorage('{nope'))).toBe(DOORS);
    expect(loadEditedDoors(fakeStorage('{"a":1}'))).toBe(DOORS);
    const bad = JSON.stringify([{ number: 1, corners: [[1, 2]], badge: [500, 5] }]);
    expect(loadEditedDoors(fakeStorage(bad))[0]).toEqual(DOORS[0]);
  });

  it('does not throw when storage is missing or blocked', () => {
    expect(loadEditedDoors(undefined)).toBeDefined();
    expect(() => saveEditedDoors(DOORS, undefined)).not.toThrow();
    const blocked = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
    };
    expect(loadEditedDoors(blocked)).toBe(DOORS);
    expect(() => saveEditedDoors(DOORS, blocked)).not.toThrow();
  });
});
