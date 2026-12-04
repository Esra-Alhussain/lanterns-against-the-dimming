import { describe, expect, it } from 'vitest';
import { MAX_OIL, START_STATE, addOil, isOilLow, light10 } from './lanternMakerLogic';

describe('Lantern Maker phone', () => {
  it('starts with 12 lanterns lit, 3 oil and the warning', () => {
    expect(START_STATE).toEqual({ lit: 12, oil: 3 });
    expect(isOilLow(START_STATE)).toBe(true);
  });

  it('lights 10 lanterns for one oil', () => {
    expect(light10(START_STATE)).toEqual({ lit: 22, oil: 2 });
  });

  it('does nothing without oil', () => {
    const empty = { lit: 50, oil: 0 };
    expect(light10(empty)).toBe(empty);
  });

  it('adds oil up to a limit', () => {
    expect(addOil(START_STATE).oil).toBe(4);
    expect(addOil({ lit: 0, oil: MAX_OIL }).oil).toBe(MAX_OIL);
  });

  it('hides the warning once there is more than 3 oil', () => {
    expect(isOilLow(addOil(START_STATE))).toBe(false);
    expect(isOilLow(light10(addOil(START_STATE)))).toBe(true);
  });
});
