import type { Scene } from '../state/gameState';

export interface Door {
  /** Door number, 1 to 8. */
  number: number;
  /** Everyday name shown to the player. */
  name: string;
  /** Centre and size of the door in the hallway art, as a percent of the scene. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The scene the door opens. Only doors 1 and 4 lead anywhere for now. */
  scene?: Scene;
}

export const LOCKED_MESSAGE = 'This door waits for more light.';

/**
 * The eight doors of the hallway art (room-hallway.jpg).
 * Doors 1 to 3 are on the left, 4 to 6 on the right (near to far), 7 and 8 at the far end.
 */
export const DOORS: Door[] = [
  { number: 1, name: 'Memory jars', x: 14, y: 46, width: 10.5, height: 50, scene: 'mission1' },
  { number: 2, name: 'Picky jars', x: 34.5, y: 45.5, width: 5.2, height: 30 },
  { number: 3, name: 'The dark lantern', x: 43, y: 44, width: 3.6, height: 22 },
  { number: 4, name: 'The repeat machine', x: 86, y: 46, width: 10.5, height: 50, scene: 'mission4' },
  { number: 5, name: 'The recipe card', x: 67.3, y: 44.5, width: 5, height: 30 },
  { number: 6, name: 'The lantern shelf', x: 58.3, y: 43, width: 3.6, height: 22 },
  { number: 7, name: 'The shop window', x: 50.8, y: 45, width: 3.6, height: 13 },
  { number: 8, name: 'The switch that remembers', x: 46.3, y: 45, width: 2.4, height: 9 },
];

export const DOOR_COUNT = DOORS.length;
