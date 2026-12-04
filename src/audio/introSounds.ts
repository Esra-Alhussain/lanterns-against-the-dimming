import type { Accents } from './accents';
import type { Atmosphere } from './atmosphere';
import type { SoundCore } from './core';
import { INTRO_CREAK_GAP, MIST_SLIDE, WARM_SLIDE, introBellGap, introLayers } from './introMath';
import { between } from './soundMath';

const rand = Math.random;

/** Partials of an old cold bell: they do not fit together, so the bell rings with a hollow shiver. */
const COLD_BELL: [number, number, number][] = [
  // [ratio to the base note, loudness, how long it rings (seconds)]
  [0.56, 0.35, 6],
  [1, 1, 5.5],
  [1.19, 0.6, 4.5],
  [1.71, 0.35, 3.5],
  [2, 0.4, 3],
  [2.74, 0.2, 2],
  [3, 0.15, 1.6],
  [4.07, 0.1, 1.2],
];

/** Partials of a warm bell: they fit together, so it sounds kind. */
const WARM_BELL: [number, number, number][] = [
  [1, 1, 6],
  [2, 0.45, 4],
  [3, 0.22, 2.6],
  [4, 0.12, 1.8],
  [5.04, 0.07, 1.2],
];

/**
 * The extra sounds of the intro, layered on top of the house atmosphere:
 *
 *  - low hollow wind (a layer of the atmosphere)
 *  - creaking floorboards and timbers
 *  - faint bell chimes far away
 *  - a soft rumble and whispers when the purple Dimming mist appears
 *
 * In Calm mode it is only soft hollow wind, very soft bells and a faint rumble.
 */
export class IntroSounds {
  private timers = new Set<number>();
  private running = false;

  constructor(
    private readonly core: SoundCore,
    private readonly atmosphere: Atmosphere,
    private readonly accents: Accents,
  ) {}

  /** The intro begins: the hollow wind rises and the creaks and bells start. */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.core.intro = true;
    this.atmosphere.setHollow(introLayers(this.core.calm).hollow);
    this.loopCreaks();
    this.loopBells();
  }

  /** The intro is over: the normal house sound comes back. */
  stop(): void {
    this.running = false;
    this.core.intro = false;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    this.atmosphere.setHollow(0);
  }

  /** Called when a slide appears. */
  slide(index: number): void {
    if (!this.running) return;
    // Follows the current Calm setting.
    this.atmosphere.setHollow(introLayers(this.core.calm).hollow);
    if (index === MIST_SLIDE) this.mist();
    else if (index === WARM_SLIDE) this.later(1.2, () => this.bell({ warm: true }));
    else this.later(0.8, () => this.bell({ warm: false }));
  }

  /** Called when the Calm setting changes while the intro plays. */
  refresh(): void {
    if (this.running) this.atmosphere.setHollow(introLayers(this.core.calm).hollow);
  }

  // ---------- Loops ----------

  private loopCreaks(): void {
    this.later(between(rand(), INTRO_CREAK_GAP[0], INTRO_CREAK_GAP[1]), () => {
      if (!this.running) return;
      if (introLayers(this.core.calm).creaks && this.core.canAccent()) {
        // Some creaks are close, some far, so the house feels all around.
        this.accents.creakNow(rand() < 0.3);
      }
      this.loopCreaks();
    });
  }

  private loopBells(): void {
    const [min, max] = introBellGap(this.core.calm);
    this.later(between(rand(), min, max), () => {
      if (!this.running) return;
      if (this.core.canAccent()) this.bell({ warm: false });
      this.loopBells();
    });
  }

  private later(seconds: number, action: () => void): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      action();
    }, seconds * 1000);
    this.timers.add(id);
  }

  // ---------- Single sounds ----------

  /** A bell far away across the sleeping city. */
  private bell({ warm }: { warm: boolean }): void {
    const { core } = this;
    if (!core.canAccent()) return;
    const { ctx } = core;
    const now = ctx.currentTime;
    const level = introLayers(core.calm).bellLevel;
    // Low notes: a church bell, not a doorbell.
    const base = warm ? 262 : between(rand(), 175, 262);
    const partials = warm ? WARM_BELL : COLD_BELL;

    const dull = ctx.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = warm ? 3200 : 2000;
    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.6, 0.6);
    dull.connect(pan);

    for (const [ratio, loud, ring] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = base * ratio;
      const env = ctx.createGain();
      core.swell(env, now, 0.13 * loud * level * (warm ? 1.2 : 1), 0.008, ring);
      osc.connect(env).connect(dull);
      osc.start(now);
      osc.stop(now + ring + 0.2);
    }
    // Far away: most of the sound is echo.
    core.out(pan, 'accent', 1);
  }

  /** The purple Dimming mist rolls in: a deep rumble, a cold swell, and whispers in the dark. */
  private mist(): void {
    const { core } = this;
    if (!core.canAccent()) return;
    const { ctx } = core;
    const now = ctx.currentTime + 0.2;
    const layers = introLayers(core.calm);
    const level = layers.rumble;
    const length = 5;

    // The rumble: dark noise and a very low tone swelling together.
    const noise = core.noiseSource();
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.setValueAtTime(70, now);
    low.frequency.linearRampToValueAtTime(190, now + length * 0.6);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.9 * level, now + length * 0.55);
    noiseGain.gain.linearRampToValueAtTime(0.0001, now + length);
    noise.connect(low).connect(noiseGain);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(46, now);
    sub.frequency.linearRampToValueAtTime(33, now + length);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.45 * level, now + length * 0.5);
    subGain.gain.linearRampToValueAtTime(0.0001, now + length);
    sub.connect(subGain);

    const sum = ctx.createGain();
    noiseGain.connect(sum);
    subGain.connect(sum);

    // A cold swell: two notes a minor second apart, like something wrong in the air.
    if (!core.calm) {
      for (const freq of [110, 116.5]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.1, now + length * 0.6);
        env.gain.linearRampToValueAtTime(0.0001, now + length + 1);
        osc.connect(env).connect(sum);
        osc.start(now);
        osc.stop(now + length + 1.2);
      }
    }

    core.out(sum, 'accent', 0.5);
    noise.start(now, core.noiseOffset());
    noise.stop(now + length + 0.1);
    sub.start(now);
    sub.stop(now + length + 0.1);

    // Whispers drift out of the mist (never in Calm mode).
    if (layers.mistWhispers) {
      this.later(1.2, () => this.accents.whisperNow());
      this.later(3.4, () => this.accents.whisperNow());
    }
  }
}
