/** The same rules as the Android app in android/LanternMaker.kt. */
export interface LanternMakerState {
  lit: number;
  oil: number;
}

/** The phone starts as in the plan: 12 lanterns lit and 3 oil. */
export const START_STATE: LanternMakerState = { lit: 12, oil: 3 };

/** The warning chip shows when the oil is 3 or less. */
export const LOW_OIL = 3;
export const MAX_OIL = 9;

export function light10(state: LanternMakerState): LanternMakerState {
  if (state.oil <= 0) return state;
  return { lit: state.lit + 10, oil: state.oil - 1 };
}

export function addOil(state: LanternMakerState): LanternMakerState {
  return { ...state, oil: Math.min(MAX_OIL, state.oil + 1) };
}

export function isOilLow(state: LanternMakerState): boolean {
  return state.oil <= LOW_OIL;
}
