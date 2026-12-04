import { Accents } from './accents';
import { Atmosphere } from './atmosphere';
import { SoundCore } from './core';
import { NARRATION_DUCK } from './introMath';
import { IntroSounds } from './introSounds';
import {
  CHAIN_CLINK_MS,
  CHIME_NOTES,
  CHIME_STEP,
  HEARTBEAT_MS,
  RELIEF_SECONDS,
  between,
  clinksAllowed,
  levelFor,
} from './soundMath';

const rand = Math.random;

/**
 * The sound of a haunted house, made in code with the Web Audio API (there are no audio files).
 *
 *  - Atmosphere (always): a sub-bass rumble that breathes, a dissonant drifting drone, howling wind
 *    with whistling sweeps, a far clock, and a big dark echo on everything.
 *  - Close and personal (now and then): creaks behind you, footsteps that stop, breathing in one ear
 *    and then the other, whispers crossing the room, moans far down the corridor, dragging chains.
 *  - Sudden scares: silence and then a sharp string sting, a door slamming close, a music box
 *    that stops mid-note.
 *
 * THE STORY RULE: how scary it is follows the Darkness meter (see `setFear`). At 100% it is at its
 * scariest. Every mission makes the house calmer and warmer. On success the scary sounds fade away
 * into a warm chime.
 *
 * SAFETY: everything goes through a limiter, the stings are kept moderate, and Calm mode has only
 * soft wind and a gentle drone, with no scares.
 *
 * Browsers only allow sound after the player has clicked or pressed a key, so `start()` is called
 * from the first user gesture. Everything begins right away after that.
 */
export class Ambience {
  private core: SoundCore | null = null;
  private atmosphere: Atmosphere | null = null;
  private accents: Accents | null = null;
  private introSounds: IntroSounds | null = null;
  /** The intro asked for its sounds before the engine existed. */
  private introWanted = false;
  private lastIntroSlide: number | null = null;
  private muted = false;
  private calm = false;
  private fear = 1;
  private nearLockedDoor = false;
  private chainsShaking = false;
  private heartbeat = 0;
  private clinks = 0;
  private timers = new Set<number>();

  /** True once the sound is running. */
  get running(): boolean {
    return this.core?.ctx.state === 'running';
  }

  /** Creates the sound and starts everything. Safe to call many times. */
  start(): void {
    if (typeof window === 'undefined') return;
    if (this.core) {
      // A later gesture can wake a context the browser kept asleep.
      if (this.core.ctx.state === 'suspended') void this.core.ctx.resume();
      return;
    }
    const Context =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;

    const core = new SoundCore(new Context());
    this.core = core;
    core.muted = this.muted;
    core.calm = this.calm;
    core.fear = this.fear;
    core.applyLevels();
    void core.ctx.resume();

    this.atmosphere = new Atmosphere(core);
    this.accents = new Accents(core);
    this.accents.start();
    this.introSounds = new IntroSounds(core, this.atmosphere, this.accents);
    if (this.introWanted) {
      this.introSounds.start();
      if (this.lastIntroSlide !== null) this.introSounds.slide(this.lastIntroSlide);
    }

    // Wind gusts and howls, from the very first seconds.
    this.later(0.5, () => this.atmosphere?.gustNow());
    this.later(1.5, () => this.atmosphere?.whistleSweep());
    this.scheduleWind();

    if (this.nearLockedDoor) this.setNearLockedDoor(true);
    if (this.chainsShaking) this.setChainsShaking(true);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.core) return;
    this.core.muted = muted;
    this.core.applyLevels();
  }

  setCalm(calm: boolean): void {
    this.calm = calm;
    if (!this.core) return;
    this.core.calm = calm;
    this.core.applyLevels();
    this.atmosphere?.update();
    this.introSounds?.refresh();
    // Calm mode: no scares and no clinking chains.
    if (this.chainsShaking) this.setChainsShaking(true);
    if (this.nearLockedDoor) this.setNearLockedDoor(true);
  }

  /**
   * How scary the house is, from 1 (scariest) to 0 (calm and warm). The game sets it from the
   * Darkness meter: 100% is the scariest, and every mission completed makes the house calmer.
   */
  setFear(fear: number): void {
    this.fear = fear;
    if (!this.core) return;
    this.core.fear = fear;
    this.atmosphere?.update();
  }

  /** A faint heartbeat while the lantern light is near a locked door (not in Calm mode). */
  setNearLockedDoor(near: boolean): void {
    this.nearLockedDoor = near;
    window.clearInterval(this.heartbeat);
    this.heartbeat = 0;
    if (near && this.core && !this.calm) {
      this.beat();
      this.heartbeat = window.setInterval(() => this.beat(), HEARTBEAT_MS);
    }
  }

  /** Chain clinks, while locked chains are shaking in the light. */
  setChainsShaking(shaking: boolean): void {
    this.chainsShaking = shaking;
    window.clearInterval(this.clinks);
    this.clinks = 0;
    if (shaking && this.core && clinksAllowed(this.calm)) {
      this.clink();
      this.clinks = window.setInterval(() => this.clink(), CHAIN_CLINK_MS);
    }
  }

  /**
   * Success: the scary sounds fade away, and a warm chime rings. The house stays quiet and
   * warm for a few seconds, then settles at its new (calmer) level.
   */
  chime(): void {
    const core = this.core;
    if (!core || core.muted) return;
    const { ctx } = core;

    // The fear drains away: the scary layers and accents fade out.
    core.hush = true;
    core.duck(0.22, 1.6);
    this.later(RELIEF_SECONDS, () => {
      core.hush = false;
      core.duck(1, 3);
    });

    // The warm chime.
    const peak = 0.24 * (core.calm ? 0.6 : 1);
    const now = ctx.currentTime + 0.35;
    CHIME_NOTES.forEach((freq, i) => {
      const start = now + i * CHIME_STEP;
      // A bell is the note plus quieter, higher partials that fade faster.
      for (const [ratio, level, decay] of [
        [1, 1, 3.2],
        [2, 0.3, 2],
        [2.76, 0.12, 1.2],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq * ratio;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peak * level, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
        osc.connect(gain);
        core.out(gain, 'ui', 0.3);
        osc.start(start);
        osc.stop(start + decay + 0.1);
      }
    });
  }

  /** Soft moth wings: a quick, airy flutter. */
  flutter(): void {
    const core = this.core;
    if (!core || core.muted || document.hidden) return;
    const { ctx } = core;
    const now = ctx.currentTime;
    const length = 0.5;

    const source = core.noiseSource();
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = between(rand(), 2400, 3400);
    band.Q.value = 1.4;

    // The wing beats: loudness pulses about 26 times a second.
    const beat = ctx.createGain();
    beat.gain.value = 0.5;
    const flap = ctx.createOscillator();
    flap.frequency.value = between(rand(), 22, 30);
    const flapDepth = ctx.createGain();
    flapDepth.gain.value = 0.5;
    flap.connect(flapDepth).connect(beat.gain);

    const env = ctx.createGain();
    core.swell(env, now, core.calm ? 0.04 : 0.1, 0.06, length);

    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.6, 0.6);

    source.connect(band).connect(beat).connect(env).connect(pan);
    core.out(pan, 'ui', 0.1);
    source.start(now, core.noiseOffset());
    flap.start(now);
    source.stop(now + length + 0.05);
    flap.stop(now + length + 0.05);
  }

  /** A page turning: a short, papery whoosh. */
  pageFlip(): void {
    const core = this.core;
    if (!core || core.muted || document.hidden) return;
    const { ctx } = core;
    const now = ctx.currentTime;

    for (const [offset, level] of [
      [0, 1],
      [0.13, 0.45],
    ] as const) {
      const start = now + offset;
      const source = core.noiseSource();
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 0.9;
      band.frequency.setValueAtTime(1300, start);
      band.frequency.exponentialRampToValueAtTime(4800, start + 0.2);
      const env = ctx.createGain();
      core.swell(env, start, 0.16 * level * (core.calm ? 0.4 : 1), 0.03, 0.21);
      source.connect(band).connect(env);
      core.out(env, 'ui', 0.12);
      source.start(start, core.noiseOffset());
      source.stop(start + 0.3);
    }
  }

  /** The intro begins: layered hollow wind, creaks, bells, and the mist sounds. */
  startIntro(): void {
    this.introWanted = true;
    this.introSounds?.start();
  }

  /** A slide of the intro appears. */
  introSlide(index: number): void {
    this.lastIntroSlide = index;
    this.introSounds?.slide(index);
  }

  /** The intro is over. The normal house sound takes over. */
  stopIntro(): void {
    this.introWanted = false;
    this.lastIntroSlide = null;
    this.introSounds?.stop();
  }

  /** Turns the house down a little while the narrator speaks, so the voice can be heard. */
  setNarrating(on: boolean): void {
    const core = this.core;
    if (!core) return;
    core.duck(on ? NARRATION_DUCK : 1, on ? 0.5 : 1.2);
  }

  /** Stops everything. */
  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    window.clearInterval(this.heartbeat);
    window.clearInterval(this.clinks);
    this.accents?.stop();
    this.introSounds?.stop();
    this.atmosphere?.dispose();
    void this.core?.ctx.close();
    this.core = null;
    this.atmosphere = null;
    this.accents = null;
  }

  // ---------- Small pieces ----------

  private later(seconds: number, action: () => void): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      action();
    }, seconds * 1000);
    this.timers.add(id);
  }

  /** Gusts and whistling keep coming, as long as the sound runs. */
  private scheduleWind(): void {
    this.later(Atmosphere.gustGap(), () => {
      this.atmosphere?.gustNow();
      if (rand() < 0.6) this.atmosphere?.whistleSweep();
      this.scheduleWind();
    });
  }

  /** One heartbeat: a low "lub" and a softer "dub". */
  private beat(): void {
    const core = this.core;
    if (!core || core.muted || core.calm || document.hidden) return;
    const { ctx } = core;
    const now = ctx.currentTime;
    const level = levelFor(core.fear);
    for (const [offset, freq, peak] of [
      [0, 62, 0.42],
      [0.17, 52, 0.3],
    ] as const) {
      const start = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, start + 0.16);
      const env = ctx.createGain();
      core.swell(env, start, peak * level, 0.02, 0.2);
      osc.connect(env);
      core.out(env, 'ui', 0);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  /** A short metal clink of a chain: a few quick, bright taps. */
  private clink(): void {
    const core = this.core;
    if (!core || core.muted || core.calm || document.hidden) return;
    const { ctx } = core;
    const now = ctx.currentTime;
    const taps = 2 + Math.floor(rand() * 3);
    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.5, 0.5);
    for (let i = 0; i < taps; i++) {
      const start = now + i * between(rand(), 0.04, 0.09);
      const base = between(rand(), 1800, 3400);
      // Metal rings with notes that do not fit together.
      for (const ratio of [1, 1.52, 2.31]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = base * ratio;
        const env = ctx.createGain();
        core.swell(env, start, (0.07 / ratio) * between(rand(), 0.6, 1), 0.002, 0.11);
        osc.connect(env).connect(pan);
        osc.start(start);
        osc.stop(start + 0.14);
      }
    }
    core.out(pan, 'ui', 0.3);
  }
}

/** The one sound engine of the game. */
export const ambience = new Ambience();
