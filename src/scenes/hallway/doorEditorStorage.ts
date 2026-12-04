import { DOORS, type Door } from '../hallwayDoors';

const KEY = 'lanterns-against-the-dimming:door-editor';

/** The door positions saved by the editor, or the built-in ones. Only used while editing. */
export function loadEditedDoors(storage: Pick<Storage, 'getItem'> | undefined = safe()): Door[] {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return DOORS;
    const saved = JSON.parse(raw) as Pick<Door, 'number' | 'corners' | 'badge'>[];
    if (!Array.isArray(saved)) return DOORS;
    return DOORS.map((door) => {
      const match = saved.find((s) => s.number === door.number);
      return match && isValid(match) ? { ...door, corners: match.corners, badge: match.badge } : door;
    });
  } catch {
    return DOORS;
  }
}

export function saveEditedDoors(doors: Door[], storage: Pick<Storage, 'setItem'> | undefined = safe()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(doors.map(({ number, corners, badge }) => ({ number, corners, badge }))));
  } catch {
    // Saving is only a convenience for the editor.
  }
}

export function clearEditedDoors(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

const isPoint = (p: unknown): boolean =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && n >= 0 && n <= 100);

function isValid(d: Pick<Door, 'corners' | 'badge'>): boolean {
  return Array.isArray(d.corners) && d.corners.length === 4 && d.corners.every(isPoint) && isPoint(d.badge);
}

function safe(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
