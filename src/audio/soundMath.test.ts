import { describe, expect, it } from 'vitest';
import {
  CHIME_NOTES,
  GUST_GAP,
  MIN_FEAR,
  MUSIC_BOX_PHRASE,
  RELIEF_SECONDS,
  SILENCE_SECONDS,
  STING_CLUSTER,
  accentAllowed,
  atmosphereFor,
  between,
  clinksAllowed,
  fearFor,
  gapFor,
  levelFor,
  masterGain,
  semitones,
  toneCutoff,
  type AccentKind,
} from './soundMath';

const KINDS = Object.keys(MIN_FEAR) as AccentKind[];

describe('fearFor (the story rule)', () => {
  it('is at its scariest at 100% darkness', () => {
    expect(fearFor(100)).toBe(1);
  });

  it('gets calmer with every mission: 100% > 75% > 50%', () => {
    expect(fearFor(75)).toBeLessThan(fearFor(100));
    expect(fearFor(50)).toBeLessThan(fearFor(75));
    expect(fearFor(75)).toBeCloseTo(0.62, 2);
    expect(fearFor(50)).toBeCloseTo(0.3, 2);
  });

  it('is nearly calm in the ending, whatever the meter says', () => {
    expect(fearFor(50, 'ending')).toBeLessThan(0.2);
  });

  it('stays between 0 and 1', () => {
    for (const d of [0, 10, 25, 50, 60, 75, 90, 100, 140]) {
      expect(fearFor(d)).toBeGreaterThanOrEqual(0);
      expect(fearFor(d)).toBeLessThanOrEqual(1);
    }
  });
});

describe('which sounds happen', () => {
  it('has no "now and then" sounds in calm mode', () => {
    for (const kind of KINDS) expect(accentAllowed(kind, 1, true)).toBe(false);
  });

  it('has every sound at full fear', () => {
    for (const kind of KINDS) expect(accentAllowed(kind, 1, false)).toBe(true);
  });

  it('keeps the jump scares for the darkest house', () => {
    for (const kind of ['sting', 'closeSlam'] as const) {
      expect(accentAllowed(kind, fearFor(100), false)).toBe(true);
      expect(accentAllowed(kind, fearFor(75), false)).toBe(true);
      expect(accentAllowed(kind, fearFor(50), false)).toBe(false);
    }
  });

  it('keeps no scary sounds in the ending, only mild ones', () => {
    const ending = fearFor(50, 'ending');
    expect(accentAllowed('sting', ending, false)).toBe(false);
    expect(accentAllowed('steps', ending, false)).toBe(false);
    expect(accentAllowed('moan', ending, false)).toBe(false);
  });
});

describe('how often and how loud', () => {
  it('has longer pauses when the house is calmer', () => {
    for (const kind of KINDS) {
      expect(gapFor(kind, 0.3)[0]).toBeGreaterThan(gapFor(kind, 1)[0]);
    }
  });

  it('keeps every range in the right order', () => {
    for (const kind of KINDS) {
      const [min, max] = gapFor(kind, 1);
      expect(min).toBeGreaterThan(0);
      expect(max).toBeGreaterThan(min);
    }
    expect(GUST_GAP[1]).toBeGreaterThan(GUST_GAP[0]);
  });

  it('is quieter when the house is calmer, and never silent', () => {
    expect(levelFor(0)).toBeGreaterThan(0);
    expect(levelFor(0.3)).toBeLessThan(levelFor(1));
    expect(levelFor(1)).toBe(1);
  });
});

describe('atmosphereFor', () => {
  it('has only soft wind and a gentle drone in calm mode', () => {
    const calm = atmosphereFor(1, true);
    expect(calm.wind).toBeGreaterThan(0);
    expect(calm.drone).toBeGreaterThan(0);
    expect(calm.sub).toBe(0);
    expect(calm.cluster).toBe(0);
    expect(calm.whistle).toBe(0);
    expect(calm.warm).toBe(0);
    expect(calm.clock).toBe(0);
  });

  it('gets scarier with fear and warmer without it', () => {
    const scary = atmosphereFor(1, false);
    const calmer = atmosphereFor(0.3, false);
    expect(calmer.sub).toBeLessThan(scary.sub);
    expect(calmer.cluster).toBeLessThan(scary.cluster);
    expect(calmer.warm).toBeGreaterThan(scary.warm);
    expect(scary.warm).toBe(0);
  });
});

describe('safety and calm mode', () => {
  it('is silent when muted', () => {
    expect(masterGain(true, false)).toBe(0);
    expect(masterGain(true, true)).toBe(0);
  });

  it('is much quieter in calm mode, and never full volume', () => {
    expect(masterGain(false, true)).toBeLessThan(masterGain(false, false) / 2);
    expect(masterGain(false, false)).toBeLessThan(1);
  });

  it('cuts the sharp high part in calm mode', () => {
    expect(toneCutoff(true)).toBeLessThan(toneCutoff(false));
  });

  it('has no chain clinks in calm mode', () => {
    expect(clinksAllowed(true)).toBe(false);
    expect(clinksAllowed(false)).toBe(true);
  });

  it('gives total silence for a few seconds before a sting', () => {
    expect(SILENCE_SECONDS[0]).toBeGreaterThan(2);
    expect(SILENCE_SECONDS[1]).toBeGreaterThan(SILENCE_SECONDS[0]);
  });

  it('lets the scary sounds stay away for a while after a success', () => {
    expect(RELIEF_SECONDS).toBeGreaterThanOrEqual(6);
  });
});

describe('music', () => {
  it('has a music box phrase of several notes', () => {
    expect(MUSIC_BOX_PHRASE.length).toBeGreaterThanOrEqual(8);
  });

  it('has a sting made of clashing notes (minor second, tritone, major seventh)', () => {
    expect(STING_CLUSTER).toContain(1);
    expect(STING_CLUSTER).toContain(6);
    expect(STING_CLUSTER).toContain(11);
  });

  it('measures notes in semitones', () => {
    expect(semitones(12)).toBeCloseTo(2, 10);
    expect(semitones(0)).toBe(1);
    expect(semitones(-12)).toBeCloseTo(0.5, 10);
  });

  it('has a warm rising C major chime', () => {
    expect(CHIME_NOTES).toHaveLength(3);
    expect([...CHIME_NOTES].sort((a, b) => a - b)).toEqual(CHIME_NOTES);
  });
});

describe('between', () => {
  it('maps 0 and 1 to the ends of the range', () => {
    expect(between(0, 9, 22)).toBe(9);
    expect(between(1, 9, 22)).toBe(22);
    expect(between(0.5, 10, 20)).toBe(15);
  });
});
