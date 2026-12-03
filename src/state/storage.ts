import {
  DIAL_MAX,
  DIAL_MIN,
  LANTERN_TARGET,
  OIL_MAX,
  OIL_MIN,
  initialState,
  type GameState,
  type Scene,
} from './gameState';

export const STORAGE_KEY = 'lanterns-against-the-dimming:save:v1';

const SCENES: Scene[] = ['intro', 'hallway', 'mission1', 'mission4', 'ending'];

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isBool = (v: unknown): v is boolean => typeof v === 'boolean';

const isIntIn = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;

/** Returns a safe GameState, or null if the data does not have the expected shape. */
export function parseSave(raw: unknown): GameState | null {
  if (!isObject(raw)) return null;
  const { scene, introSeen, calmMode, completed, m1, m4 } = raw;

  if (typeof scene !== 'string' || !SCENES.includes(scene as Scene)) return null;
  if (!isBool(introSeen) || !isBool(calmMode)) return null;
  if (!isObject(completed) || !isBool(completed.m1) || !isBool(completed.m4)) return null;
  if (!isObject(m1) || !isIntIn(m1.oil, OIL_MIN, OIL_MAX) || !isBool(m1.revealed)) return null;
  if (
    !isObject(m4) ||
    !isIntIn(m4.made, 0, LANTERN_TARGET) ||
    !isIntIn(m4.dial, DIAL_MIN, DIAL_MAX) ||
    !(m4.pulled === null || isIntIn(m4.pulled, DIAL_MIN, DIAL_MAX)) ||
    !isBool(m4.machineAwake) ||
    !isBool(m4.revealed)
  ) {
    return null;
  }

  const state: GameState = {
    scene: scene as Scene,
    introSeen,
    calmMode,
    completed: { m1: completed.m1, m4: completed.m4 },
    m1: { oil: m1.oil, revealed: m1.revealed },
    m4: {
      made: m4.made,
      dial: m4.dial,
      pulled: m4.pulled,
      machineAwake: m4.machineAwake,
      revealed: m4.revealed,
    },
  };

  // Reject saves that break the game rules (e.g. mission 4 done before mission 1).
  if (state.completed.m4 && !state.completed.m1) return null;
  if (state.scene === 'mission4' && !state.completed.m1) return null;
  if (state.scene === 'ending' && !state.completed.m4) return null;
  return state;
}

export function loadState(storage: Pick<Storage, 'getItem'> | undefined = safeStorage()): GameState {
  try {
    const text = storage?.getItem(STORAGE_KEY);
    if (!text) return initialState;
    return parseSave(JSON.parse(text)) ?? initialState;
  } catch {
    return initialState;
  }
}

export function saveState(
  state: GameState,
  storage: Pick<Storage, 'setItem'> | undefined = safeStorage(),
): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full, blocked or missing. The game keeps working without saving.
  }
}

function safeStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
