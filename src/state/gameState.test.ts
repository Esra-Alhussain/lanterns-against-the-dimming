import { describe, expect, it } from 'vitest';
import {
  darknessOf,
  gameReducer,
  initialState,
  isDoorUnlocked,
  missionsDone,
  type GameAction,
  type GameState,
} from './gameState';

const run = (actions: GameAction[], from: GameState = initialState) =>
  actions.reduce(gameReducer, from);

const withM1Done = () =>
  run([{ type: 'setOil', oil: 3 }, { type: 'revealM1' }, { type: 'completeMission', mission: 'm1' }]);

const wakeMachine = (s: GameState) =>
  run([{ type: 'makeOne' }, { type: 'makeOne' }, { type: 'makeOne' }], s);

describe('darkness', () => {
  it('is 100, 75 and 50 as missions are completed', () => {
    expect(darknessOf(initialState)).toBe(100);
    const afterM1 = withM1Done();
    expect(darknessOf(afterM1)).toBe(75);
    const afterM4 = run(
      [{ type: 'setDial', dial: 100 }, { type: 'pull' }, { type: 'completeMission', mission: 'm4' }],
      wakeMachine(afterM1),
    );
    expect(darknessOf(afterM4)).toBe(50);
    expect(missionsDone(afterM4)).toBe(2);
  });
});

describe('scene routing', () => {
  it('moves from the intro to the hallway', () => {
    const s = run([{ type: 'finishIntro' }]);
    expect(s.scene).toBe('hallway');
    expect(s.introSeen).toBe(true);
  });

  it('keeps door 4 locked until mission 1 is done', () => {
    expect(isDoorUnlocked(initialState, 4)).toBe(false);
    expect(run([{ type: 'goto', scene: 'mission4' }]).scene).toBe('intro');
    const s = run([{ type: 'goto', scene: 'mission4' }], withM1Done());
    expect(s.scene).toBe('mission4');
  });

  it('keeps the ending locked until mission 4 is done', () => {
    expect(run([{ type: 'goto', scene: 'ending' }], withM1Done()).scene).toBe('intro');
  });

  it('only doors 1 and 4 can ever open', () => {
    for (const door of [2, 3, 5, 6, 7, 8]) expect(isDoorUnlocked(withM1Done(), door)).toBe(false);
  });
});

describe('calm mode', () => {
  it('toggles on and off', () => {
    const on = run([{ type: 'toggleCalm' }]);
    expect(on.calmMode).toBe(true);
    expect(gameReducer(on, { type: 'toggleCalm' }).calmMode).toBe(false);
  });
});

describe('mission 1 state', () => {
  it('keeps oil between 0 and 5', () => {
    expect(run([{ type: 'setOil', oil: 99 }]).m1.oil).toBe(5);
    expect(run([{ type: 'setOil', oil: -4 }]).m1.oil).toBe(0);
  });

  it('lets the oil go past 3 before the card is revealed', () => {
    const s = run([{ type: 'setOil', oil: 3 }, { type: 'setOil', oil: 4 }]);
    expect(s.m1.oil).toBe(4);
    expect(s.m1.revealed).toBe(false);
  });

  it('reveals only when the oil is exactly 3, then locks the jar', () => {
    expect(run([{ type: 'setOil', oil: 2 }, { type: 'revealM1' }]).m1.revealed).toBe(false);
    expect(run([{ type: 'setOil', oil: 4 }, { type: 'revealM1' }]).m1.revealed).toBe(false);
    const done = run([{ type: 'setOil', oil: 3 }, { type: 'revealM1' }]);
    expect(done.m1.revealed).toBe(true);
    expect(gameReducer(done, { type: 'setOil', oil: 5 }).m1.oil).toBe(3);
  });

  it('cannot complete the mission before success', () => {
    const s = run([{ type: 'setOil', oil: 2 }, { type: 'completeMission', mission: 'm1' }]);
    expect(s.completed.m1).toBe(false);
  });
});

describe('mission 4 state', () => {
  it('counts lanterns and wakes the machine after 3', () => {
    const two = run([{ type: 'makeOne' }, { type: 'makeOne' }]);
    expect(two.m4.machineAwake).toBe(false);
    const three = gameReducer(two, { type: 'makeOne' });
    expect(three.m4.made).toBe(3);
    expect(three.m4.machineAwake).toBe(true);
  });

  it('never counts past 100 lanterns', () => {
    let s = initialState;
    for (let i = 0; i < 130; i++) s = gameReducer(s, { type: 'makeOne' });
    expect(s.m4.made).toBe(100);
  });

  it('ignores the dial and lever while the machine sleeps', () => {
    const s = run([{ type: 'setDial', dial: 50 }, { type: 'pull' }]);
    expect(s.m4.dial).toBe(1);
    expect(s.m4.pulled).toBeNull();
  });

  it('keeps the dial between 1 and 120', () => {
    const awake = wakeMachine(initialState);
    expect(gameReducer(awake, { type: 'setDial', dial: 500 }).m4.dial).toBe(120);
    expect(gameReducer(awake, { type: 'setDial', dial: -5 }).m4.dial).toBe(1);
  });

  it('records a wrong pull without revealing', () => {
    const s = run([{ type: 'setDial', dial: 99 }, { type: 'pull' }], wakeMachine(initialState));
    expect(s.m4.pulled).toBe(99);
    expect(s.m4.revealed).toBe(false);
  });

  it('records a pull of more than 100 without revealing', () => {
    const s = run([{ type: 'setDial', dial: 120 }, { type: 'pull' }], wakeMachine(initialState));
    expect(s.m4.pulled).toBe(120);
    expect(s.m4.revealed).toBe(false);
    const again = gameReducer(gameReducer(s, { type: 'setDial', dial: 100 }), { type: 'pull' });
    expect(again.m4.revealed).toBe(true);
  });

  it('reveals only when pulled at exactly 100', () => {
    const exact = run([{ type: 'setDial', dial: 100 }, { type: 'pull' }], wakeMachine(initialState));
    expect(exact.m4.revealed).toBe(true);
  });
});

describe('reset', () => {
  it('returns to the initial state', () => {
    expect(run([{ type: 'toggleCalm' }, { type: 'reset' }])).toEqual(initialState);
  });
});
