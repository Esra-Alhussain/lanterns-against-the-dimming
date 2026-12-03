import { describe, expect, it } from 'vitest';
import { initialState, isDoorPlayable, isDoorUnlocked } from '../state/gameState';
import { DOORS, DOOR_COUNT, LOCKED_MESSAGE } from './hallwayDoors';

describe('hallway doors', () => {
  it('has the eight doors from the plan, in order', () => {
    expect(DOOR_COUNT).toBe(8);
    expect(DOORS.map((d) => d.name)).toEqual([
      'Memory jars',
      'Picky jars',
      'The dark lantern',
      'The repeat machine',
      'The recipe card',
      'The lantern shelf',
      'The shop window',
      'The switch that remembers',
    ]);
    expect(DOORS.map((d) => d.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it('only doors 1 and 4 lead to a scene', () => {
    const open = DOORS.filter((d) => d.scene).map((d) => [d.number, d.scene]);
    expect(open).toEqual([
      [1, 'mission1'],
      [4, 'mission4'],
    ]);
    for (const door of DOORS) expect(isDoorPlayable(door.number)).toBe(Boolean(door.scene));
  });

  it('keeps every door inside the picture', () => {
    for (const d of DOORS) {
      expect(d.x - d.width / 2).toBeGreaterThanOrEqual(0);
      expect(d.x + d.width / 2).toBeLessThanOrEqual(100);
      expect(d.y - d.height / 2).toBeGreaterThanOrEqual(0);
      expect(d.y + d.height / 2).toBeLessThanOrEqual(100);
    }
  });

  it('unlocks door 4 only after mission 1', () => {
    expect(isDoorUnlocked(initialState, 1)).toBe(true);
    expect(isDoorUnlocked(initialState, 4)).toBe(false);
    expect(isDoorUnlocked({ ...initialState, completed: { m1: true, m4: false } }, 4)).toBe(true);
  });

  it('uses the locked message from the plan', () => {
    expect(LOCKED_MESSAGE).toBe('This door waits for more light.');
  });
});
