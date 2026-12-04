import { describe, expect, it } from 'vitest';
import { initialState, isDoorPlayable, isDoorUnlocked } from '../state/gameState';
import {
  DOORS,
  DOOR_COUNT,
  LOCKED_MESSAGE,
  boundsOf,
  clampPoint,
  clipPathFor,
  doorsToText,
  movePoint,
} from './hallwayDoors';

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

  it('keeps every corner and badge inside the picture', () => {
    for (const d of DOORS) {
      for (const [x, y] of [...d.corners, d.badge]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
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

describe('door shapes', () => {
  const corners: [[number, number], [number, number], [number, number], [number, number]] = [
    [10, 10],
    [30, 20],
    [30, 80],
    [10, 90],
  ];

  it('finds the box around the four corners', () => {
    expect(boundsOf(corners)).toEqual({ left: 10, top: 10, width: 20, height: 80 });
  });

  it('turns the corners into a clip-path inside that box', () => {
    expect(clipPathFor(corners)).toBe('polygon(0.00% 0.00%, 100.00% 12.50%, 100.00% 87.50%, 0.00% 100.00%)');
  });

  it('does not divide by zero for a flat shape', () => {
    expect(clipPathFor([[5, 5], [5, 5], [5, 5], [5, 5]])).toContain('0.00% 0.00%');
  });

  it('keeps a moved point inside the picture', () => {
    expect(clampPoint([120, -4])).toEqual([100, 0]);
  });

  it('moves one corner or the badge without touching the other doors', () => {
    const moved = movePoint(DOORS, 2, 1, [40, 40]);
    expect(moved[1].corners[1]).toEqual([40, 40]);
    expect(moved[1].corners[0]).toEqual(DOORS[1].corners[0]);
    expect(moved[0]).toBe(DOORS[0]);
    expect(movePoint(DOORS, 3, -1, [1, 2])[2].badge).toEqual([1, 2]);
  });

  it('writes positions as text that can be pasted back', () => {
    const text = doorsToText([DOORS[0]]);
    expect(text).toContain('number: 1');
    expect(text).toContain('corners: [[10.4, 8.9]');
    expect(text).toContain('badge: [15.4, 18]');
  });
});
