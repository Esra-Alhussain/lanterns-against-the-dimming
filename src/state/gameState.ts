export type Scene = 'intro' | 'hallway' | 'mission1' | 'mission4' | 'ending';
export type MissionId = 'm1' | 'm4';

export const OIL_MIN = 0;
export const OIL_MAX = 5;
export const OIL_TARGET = 3;
export const DIAL_MIN = 1;
export const DIAL_MAX = 120;
export const LANTERN_TARGET = 100;
export const MACHINE_WAKE_AT = 3;

export interface GameState {
  scene: Scene;
  introSeen: boolean;
  calmMode: boolean;
  completed: Record<MissionId, boolean>;
  m1: { oil: number; revealed: boolean };
  m4: {
    made: number;
    dial: number;
    /** The dial value used on the last pull, or null if the lever was not pulled yet. */
    pulled: number | null;
    machineAwake: boolean;
    revealed: boolean;
  };
}

export type GameAction =
  | { type: 'goto'; scene: Scene }
  | { type: 'finishIntro' }
  | { type: 'toggleCalm' }
  | { type: 'setOil'; oil: number }
  | { type: 'revealM1' }
  | { type: 'makeOne' }
  | { type: 'setDial'; dial: number }
  | { type: 'pull' }
  | { type: 'completeMission'; mission: MissionId }
  | { type: 'reset' };

export const initialState: GameState = {
  scene: 'intro',
  introSeen: false,
  calmMode: false,
  completed: { m1: false, m4: false },
  m1: { oil: 0, revealed: false },
  m4: { made: 0, dial: 1, pulled: null, machineAwake: false, revealed: false },
};

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(n)));

/** Darkness is derived from completed missions so it cannot drift: 100, 75 or 50. */
export function darknessOf(state: GameState): number {
  if (state.completed.m4) return 50;
  if (state.completed.m1) return 75;
  return 100;
}

export function missionsDone(state: GameState): number {
  return Number(state.completed.m1) + Number(state.completed.m4);
}

/** Door numbers match the hallway: 1 = Memory jars, 4 = The repeat machine. */
export function isDoorPlayable(door: number): boolean {
  return door === 1 || door === 4;
}

export function isDoorUnlocked(state: GameState, door: number): boolean {
  if (door === 1) return true;
  if (door === 4) return state.completed.m1;
  return false;
}

function canEnter(state: GameState, scene: Scene): boolean {
  if (scene === 'mission4') return state.completed.m1;
  if (scene === 'ending') return state.completed.m4;
  return true;
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'goto':
      return canEnter(state, action.scene) ? { ...state, scene: action.scene } : state;

    case 'finishIntro':
      return { ...state, introSeen: true, scene: 'hallway' };

    case 'toggleCalm':
      return { ...state, calmMode: !state.calmMode };

    case 'setOil': {
      if (state.m1.revealed) return state;
      return { ...state, m1: { ...state.m1, oil: clamp(action.oil, OIL_MIN, OIL_MAX) } };
    }

    // The scene sends this once the lantern has stayed at 3 oil for a moment.
    case 'revealM1':
      return state.m1.oil === OIL_TARGET ? { ...state, m1: { ...state.m1, revealed: true } } : state;

    case 'makeOne': {
      if (state.m4.revealed) return state;
      const made = Math.min(LANTERN_TARGET, state.m4.made + 1);
      return {
        ...state,
        m4: { ...state.m4, made, machineAwake: state.m4.machineAwake || made >= MACHINE_WAKE_AT },
      };
    }

    case 'setDial': {
      if (!state.m4.machineAwake || state.m4.revealed) return state;
      return { ...state, m4: { ...state.m4, dial: clamp(action.dial, DIAL_MIN, DIAL_MAX) } };
    }

    case 'pull': {
      if (!state.m4.machineAwake || state.m4.revealed) return state;
      const pulled = state.m4.dial;
      return { ...state, m4: { ...state.m4, pulled, revealed: pulled === LANTERN_TARGET } };
    }

    case 'completeMission': {
      const succeeded = action.mission === 'm1' ? state.m1.revealed : state.m4.revealed;
      if (!succeeded) return state;
      return { ...state, completed: { ...state.completed, [action.mission]: true } };
    }

    case 'reset':
      return initialState;
  }
}
