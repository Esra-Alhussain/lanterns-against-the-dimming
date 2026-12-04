import type { SoundCore } from './core';
import { CLOCK_TICK_MS, GUST_GAP, atmosphereFor, between, semitones } from './soundMath';

const rand = Math.random;

interface Level {
  gain: GainNode;
}

/**
 * The sound that is always there, like the house itself:
 *
 *  - a deep sub-bass rumble that pulses slowly, as if the house is breathing
 *  - a dissonant drone (minor second and tritone) whose notes slowly drift out of tune
 *  - wind that howls through cracks, with eerie whistling sweeps and rising gusts
 *  - a far ticking clock
 *  - a soft warm chord that grows as the house calms down
 *
 * How loud each part is follows the fear level (see soundMath.atmosphereFor).
 */
export class Atmosphere {
  private readonly sub: Level;
  private readonly cluster: Level;
  private readonly drone: Level;
  private readonly warm: Level;
  private readonly wind: Level;
  private readonly whistle: Level;
  /** The hollow wind of the intro: wind blowing across an empty bottle. */
  private readonly hollow: Level;
  private hollowTarget = 0;
  private readonly gust: { gain: GainNode; filter: BiquadFilterNode };
  private readonly whistleFilter: BiquadFilterNode;
  private clockTimer = 0;
  private ticking = false;
  private clockLevel = 1;

  constructor(private readonly core: SoundCore) {
    const { ctx } = core;
    const level = (): Level => {
      const gain = ctx.createGain();
      gain.gain.value = 0;
      core.out(gain, 'atmos', 0);
      return { gain };
    };

    this.sub = level();
    this.cluster = level();
    this.drone = level();
    this.warm = level();
    this.wind = level();
    this.whistle = level();
    this.hollow = level();

    this.buildSub(ctx);
    this.buildCluster(ctx);
    this.buildDrone(ctx);
    this.buildWarm(ctx);
    this.buildWind(ctx);
    this.buildHollow(ctx);
    this.whistleFilter = this.buildWhistle(ctx);
    this.gust = this.buildGust(ctx);
    this.update();

    this.clockTimer = window.setInterval(() => this.tick(), CLOCK_TICK_MS);
  }

  /** Moves every layer to the loudness the fear level and Calm mode ask for. */
  update(): void {
    const { ctx, fear, calm } = this.core;
    const now = ctx.currentTime;
    const levels = atmosphereFor(fear, calm);
    const to = (level: Level, value: number, seconds: number) => {
      level.gain.gain.cancelScheduledValues(now);
      level.gain.gain.setTargetAtTime(value, now, seconds);
    };
    // Slow changes, so the house seems to change its mood rather than switch.
    to(this.sub, levels.sub * 0.8, 1.5);
    to(this.cluster, levels.cluster * 0.34, 2);
    to(this.drone, levels.drone * 0.5, 1.5);
    to(this.warm, levels.warm * 0.28, 2.5);
    to(this.wind, levels.wind * 0.55, 1.5);
    to(this.whistle, levels.whistle * 0.45, 1.5);
    to(this.hollow, this.hollowTarget * 0.7, 1.2);
    this.clockLevel = levels.clock;
  }

  /** Turns the hollow wind of the intro up or down (0 = off). */
  setHollow(level: number): void {
    this.hollowTarget = level;
    this.update();
  }

  /** The wind rises and falls in a gust. */
  gustNow(): void {
    const { ctx, calm, fear } = this.core;
    const now = ctx.currentTime;
    const rise = between(rand(), 1.4, 3);
    const fall = between(rand(), 2, 4.5);
    const peak = between(rand(), 0.25, 0.55) * (calm ? 0.45 : 0.6 + 0.4 * fear);
    const { gain, filter } = this.gust;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(peak, now + rise);
    gain.gain.linearRampToValueAtTime(0.02, now + rise + fall);
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.linearRampToValueAtTime(between(rand(), 800, 1400), now + rise);
    filter.frequency.linearRampToValueAtTime(360, now + rise + fall);
  }

  /** The wind whistles through a crack: a thin, resonant note that sweeps up or down. */
  whistleSweep(): void {
    const { ctx } = this.core;
    const now = ctx.currentTime;
    const length = between(rand(), 3, 6);
    const from = between(rand(), 700, 1100);
    const to = between(rand(), 1300, 2100);
    const up = rand() < 0.5;
    const f = this.whistleFilter.frequency;
    f.cancelScheduledValues(now);
    f.setValueAtTime(up ? from : to, now);
    f.exponentialRampToValueAtTime(up ? to : from, now + length);
  }

  /** The time (in seconds) until the next gust, whistle sweep. */
  static gustGap(): number {
    return between(rand(), GUST_GAP[0], GUST_GAP[1]);
  }

  dispose(): void {
    window.clearInterval(this.clockTimer);
  }

  // ---------- Building the layers ----------

  /** Two very low tones that beat against each other, with a slow "breathing" swell. */
  private buildSub(ctx: AudioContext): void {
    const breath = ctx.createGain();
    breath.gain.value = 0.55;
    // The swell: about one breath every 6 seconds.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.165;
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(breath.gain);
    lfo.start();

    for (const [freq, level] of [
      [34, 0.9],
      [34.4, 0.8],
      // A higher copy, so small speakers can still make the rumble felt.
      [68.5, 0.3],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(breath);
      osc.start();
    }
    breath.connect(this.sub.gain);
  }

  /** Notes that clash (a minor second and a tritone) and slowly drift out of tune. */
  private buildCluster(ctx: AudioContext): void {
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 700;
    soft.Q.value = 0.6;
    soft.connect(this.cluster.gain);

    const root = 55;
    // [ratio to the root, drift speed]
    for (const [ratio, speed] of [
      [1, 0.031],
      [semitones(1), 0.047], // a minor second above: the uneasy beating
      [semitones(6), 0.038], // a tritone: the devil's interval
      [semitones(13), 0.052],
      [semitones(18), 0.029],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = root * ratio;
      // The pitch wanders by a few cents, never settling.
      const drift = ctx.createOscillator();
      drift.frequency.value = speed;
      const driftDepth = ctx.createGain();
      driftDepth.gain.value = 22;
      drift.connect(driftDepth).connect(osc.detune);
      const g = ctx.createGain();
      g.gain.value = 0.22;
      osc.connect(g).connect(soft);
      osc.start();
      drift.start();
    }
  }

  /** A gentle plain drone: the only part that stays in Calm mode (with the wind). */
  private buildDrone(ctx: AudioContext): void {
    for (const [freq, detune, gain] of [
      [55, 0, 0.5],
      [55, 7, 0.4],
      [82.4, -5, 0.22],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g).connect(this.drone.gain);
      osc.start();
    }
  }

  /** A soft C major chord. It grows as the house gets calmer and warmer. */
  private buildWarm(ctx: AudioContext): void {
    for (const [freq, gain, speed] of [
      [130.8, 0.5, 0.11],
      [196, 0.4, 0.083],
      [261.6, 0.25, 0.14],
      [329.6, 0.2, 0.097],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const tremolo = ctx.createGain();
      tremolo.gain.value = gain;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = speed;
      const depth = ctx.createGain();
      depth.gain.value = gain * 0.4;
      lfo.connect(depth).connect(tremolo.gain);
      osc.connect(tremolo).connect(this.warm.gain);
      osc.start();
      lfo.start();
    }
  }

  /** The wind rush: low filtered noise, slowly drifting. */
  private buildWind(ctx: AudioContext): void {
    const source = this.core.noiseSource(true);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const drift = ctx.createOscillator();
    drift.frequency.value = 0.06;
    const driftDepth = ctx.createGain();
    driftDepth.gain.value = 130;
    drift.connect(driftDepth).connect(filter.frequency);
    source.connect(filter).connect(this.wind.gain);
    source.start();
    drift.start();
  }

  /** A low, hollow whoosh: noise through two narrow low bands, like wind over the mouth of a bottle. */
  private buildHollow(ctx: AudioContext): void {
    const source = this.core.noiseSource(true);
    const boost = ctx.createGain();
    boost.gain.value = 5;
    source.connect(boost);
    const swell = ctx.createGain();
    swell.gain.value = 0.6;
    const swellLfo = ctx.createOscillator();
    swellLfo.frequency.value = 0.08;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.4;
    swellLfo.connect(swellDepth).connect(swell.gain);
    for (const [freq, q] of [
      [170, 12],
      [340, 10],
    ] as const) {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = freq;
      band.Q.value = q;
      // The note drifts a little, so it feels like moving air.
      const drift = ctx.createOscillator();
      drift.frequency.value = 0.043 + freq / 20000;
      const driftDepth = ctx.createGain();
      driftDepth.gain.value = freq * 0.12;
      drift.connect(driftDepth).connect(band.frequency);
      boost.connect(band).connect(swell);
      drift.start();
    }
    swell.connect(this.hollow.gain);
    source.start(0, 2.1);
    swellLfo.start();
  }

  /** The howl: noise through a very resonant filter, so it sings like wind in a crack. */
  private buildWhistle(ctx: AudioContext): BiquadFilterNode {
    const source = this.core.noiseSource(true);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 22;
    // The pitch wanders on its own, and the loudness swells and fades.
    const wander = ctx.createOscillator();
    wander.frequency.value = 0.07;
    const wanderDepth = ctx.createGain();
    wanderDepth.gain.value = 260;
    wander.connect(wanderDepth).connect(filter.frequency);
    const swell = ctx.createGain();
    swell.gain.value = 0.55;
    const swellLfo = ctx.createOscillator();
    swellLfo.frequency.value = 0.09;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.45;
    swellLfo.connect(swellDepth).connect(swell.gain);
    // A resonant filter is quiet, so the noise is boosted before it.
    const boost = ctx.createGain();
    boost.gain.value = 5;
    source.connect(boost).connect(filter).connect(swell).connect(this.whistle.gain);
    source.start(0, 1.3);
    wander.start();
    swellLfo.start();
    return filter;
  }

  /** The gusting layer: its loudness is set by `gustNow`. */
  private buildGust(ctx: AudioContext): { gain: GainNode; filter: BiquadFilterNode } {
    const source = this.core.noiseSource(true);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.value = 0.02;
    source.connect(filter).connect(gain).connect(this.wind.gain);
    source.start(0, 0.6);
    return { gain, filter };
  }

  /** A clock far away in the house: a soft tick, a lower tock. */
  private tick(): void {
    const { core } = this;
    if (!core.canAccent() || core.calm || this.clockLevel <= 0) return;
    const { ctx } = core;
    const now = ctx.currentTime;
    this.ticking = !this.ticking;
    const source = core.noiseSource();
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = this.ticking ? 1900 : 1400;
    band.Q.value = 4;
    const env = ctx.createGain();
    core.swell(env, now, 0.1 * this.clockLevel, 0.004, 0.07);
    source.connect(band).connect(env);
    core.out(env, 'atmos', 0.8);
    source.start(now, core.noiseOffset());
    source.stop(now + 0.1);
  }
}
