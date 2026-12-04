import type { Scene } from '../state/gameState';

/** A point in the hallway picture, as percents: [x, y], from the left and from the top. */
export type Point = [number, number];

/** The four corners of a door as painted: top-left, top-right, bottom-right, bottom-left. */
export type Corners = [Point, Point, Point, Point];

export interface Door {
  /** Door number, 1 to 8. */
  number: number;
  /** Everyday name shown to the player. */
  name: string;
  /** The painted door is drawn in perspective, so it is a four-corner shape, not a rectangle. */
  corners: Corners;
  /** Where the number badge sits. */
  badge: Point;
  /** The scene the door opens. Only doors 1 and 4 lead anywhere for now. */
  scene?: Scene;
}

export const LOCKED_MESSAGE = 'This door waits for more light.';

/**
 * The eight doors of the hallway art (room-hallway.jpg).
 * Doors 1 to 3 are on the left, 4 to 6 on the right (near to far), 7 and 8 at the far end.
 * The corners were set by eye. Fix them with the hidden editor: open the game with ?edit=doors
 */
export const DOORS: Door[] = [
  {
    number: 1,
    name: 'Memory jars',
    corners: [[10.4, 8.9], [20.1, 16.8], [20.7, 77.9], [10.7, 84.4]],
    badge: [15.4, 18],
    scene: 'mission1',
  },
  {
    number: 2,
    name: 'Picky jars',
    corners: [[32.4, 26.6], [37.1, 31.2], [37.1, 58.8], [32.6, 63.4]],
    badge: [34.8, 33],
  },
  {
    number: 3,
    name: 'The dark lantern',
    corners: [[41.7, 35.9], [44.2, 38.1], [44.3, 52.2], [41.7, 54.1]],
    badge: [43, 39.5],
  },
  {
    number: 4,
    name: 'The repeat machine',
    corners: [[82, 15.9], [91.4, 8.9], [90.9, 84.4], [82.6, 77.9]],
    badge: [86.7, 17.5],
    scene: 'mission4',
  },
  {
    number: 5,
    name: 'The recipe card',
    corners: [[65.2, 30.8], [69.4, 26.6], [69.4, 59.7], [65.2, 64.4]],
    badge: [67.3, 32],
  },
  {
    number: 6,
    name: 'The lantern shelf',
    corners: [[56.8, 38.1], [59.4, 35.9], [59.4, 52.2], [56.8, 54.6]],
    badge: [58.1, 39.5],
  },
  {
    number: 7,
    name: 'The shop window',
    corners: [[48.2, 41.8], [52.3, 41.8], [52.3, 51.8], [48.2, 51.8]],
    badge: [50.2, 44],
  },
  {
    number: 8,
    name: 'The switch that remembers',
    corners: [[44.9, 43.1], [46.2, 43.8], [46.2, 49.9], [44.9, 50.4]],
    badge: [45.5, 45],
  },
];

export const DOOR_COUNT = DOORS.length;

export interface Bounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The smallest rectangle around the four corners, in percents of the picture. */
export function boundsOf(corners: Corners): Bounds {
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
}

/** CSS clip-path that cuts a box (placed at `bounds`) down to the four-corner shape. */
export function clipPathFor(corners: Corners, bounds: Bounds = boundsOf(corners)): string {
  const point = ([x, y]: Point) => {
    const px = bounds.width === 0 ? 0 : ((x - bounds.left) / bounds.width) * 100;
    const py = bounds.height === 0 ? 0 : ((y - bounds.top) / bounds.height) * 100;
    return `${px.toFixed(2)}% ${py.toFixed(2)}%`;
  };
  return `polygon(${corners.map(point).join(', ')})`;
}

/** The corner of a door (and its badge) as text, for the editor's "Copy positions" button. */
export function doorsToText(doors: Pick<Door, 'number' | 'corners' | 'badge'>[]): string {
  const round = (n: number) => Math.round(n * 10) / 10;
  const pair = ([x, y]: Point) => `[${round(x)}, ${round(y)}]`;
  const lines = doors.map(
    (d) => `  { number: ${d.number}, corners: [${d.corners.map(pair).join(', ')}], badge: ${pair(d.badge)} },`,
  );
  return `// Door positions, in percents of the hallway picture\n[\n${lines.join('\n')}\n]`;
}

/** Keeps a point inside the picture. */
export function clampPoint([x, y]: Point): Point {
  return [Math.min(100, Math.max(0, x)), Math.min(100, Math.max(0, y))];
}

/** Moves one corner (0 to 3) or the badge (-1) of a door, and returns the new list. */
export function movePoint(doors: Door[], number: number, which: number, to: Point): Door[] {
  const point = clampPoint(to);
  return doors.map((door) => {
    if (door.number !== number) return door;
    if (which === -1) return { ...door, badge: point };
    const corners = door.corners.map((c, i) => (i === which ? point : c)) as Corners;
    return { ...door, corners };
  });
}
