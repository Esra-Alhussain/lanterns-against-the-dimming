import type { SoundCore } from './core';
import {
  MUSIC_BOX_PHRASE,
  SILENCE_SECONDS,
  STING_CLUSTER,
  accentAllowed,
  between,
  gapFor,
  levelFor,
  semitones,
  type AccentKind,
} from './soundMath';

const rand = Math.random;

/**
 * The sounds that happen now and then. Some are close and personal (stereo, unpredictable),
 * some are sudden scares. How often and how loud they are follows the fear level, and Calm mode
 * has none of them.
 */
export class Accents {
  private timers = new Set<number>();
  private stopped = false;

  constructor(private readonly core: SoundCore) {}

  /** Every kind of sound, with the method that plays it. */
  private readonly players: Record<AccentKind, () => void> = {
    farCreak: () => this.farCreak(),
    behind: () => this.creakBehind(),
    whisper: () => this.whisperAcross(),
    moan: () => this.moan(),
    breath: () => this.breathing(),
    musicBox: () => this.musicBox(),
    steps: () => this.footsteps(),
    chains: () => this.chainsDragging(),
    farSlam: () => this.farSlam(),
    closeSlam: () => this.closeSlam(),
    sting: () => this.silenceThenSting(),
  };

  /** Starts every kind on its own random timer. The first few come soon after the first click. */
  start(): void {
    (Object.keys(this.players) as AccentKind[]).forEach((kind) => this.schedule(kind));
    // The house wakes up quickly, so the first click is not followed by half a minute of nothing.
    this.once(1.8, 'behind');
    this.once(4.5, 'whisper');
    this.once(8, 'moan');
    this.once(12, 'farSlam');
  }

  stop(): void {
    this.stopped = true;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
  }

  /** A wooden creak right now, whatever the mood (the intro uses it). */
  creakNow(near = false): void {
    if (this.stopped || !this.core.canAccent()) return;
    this.creak({ near });
  }

  /** Whispers crossing from one side to the other, right now (the intro uses it). */
  whisperNow(): void {
    if (this.stopped || !this.core.canAccent()) return;
    this.whisperAcross();
  }

  /** Plays a sound of one kind now, if the house is in the right mood for it. */
  private play(kind: AccentKind): void {
    const { core } = this;
    if (this.stopped || core.intro || !core.canAccent()) return;
    if (!accentAllowed(kind, core.fear, core.calm)) return;
    this.players[kind]();
  }

  private once(seconds: number, kind: AccentKind): void {
    this.later(seconds, () => this.play(kind));
  }

  private schedule(kind: AccentKind): void {
    const [min, max] = gapFor(kind, this.core.fear);
    this.later(between(rand(), min, max), () => {
      this.play(kind);
      if (!this.stopped) this.schedule(kind);
    });
  }

  private later(seconds: number, action: () => void): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      action();
    }, seconds * 1000);
    this.timers.add(id);
  }

  private get level(): number {
    return levelFor(this.core.fear);
  }

  // ---------- Close and personal ----------

  /** A creak far away in the house. */
  private farCreak(): void {
    this.creak({ near: false });
  }

  /** Floorboards creaking right behind the player: close, dry, low, in the middle. */
  private creakBehind(): void {
    this.creak({ near: true });
  }

  private creak({ near }: { near: boolean }): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime;
    const length = between(rand(), near ? 0.9 : 0.8, near ? 1.7 : 2);
    const start = between(rand(), near ? 62 : 80, near ? 110 : 160);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(start, now);
    osc.frequency.linearRampToValueAtTime(start * between(rand(), 0.72, 1.4), now + length);

    // A fast, uneven wobble makes the wood sound rough.
    const wobble = ctx.createOscillator();
    wobble.frequency.value = between(rand(), 6, 16);
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = near ? 14 : 10;
    wobble.connect(wobbleDepth).connect(osc.frequency);

    const body = ctx.createBiquadFilter();
    body.type = 'bandpass';
    body.frequency.value = near ? between(rand(), 220, 520) : between(rand(), 320, 900);
    body.Q.value = near ? 6 : 7;

    const gain = ctx.createGain();
    core.swell(gain, now, (near ? 0.34 : 0.14) * this.level, near ? 0.1 : 0.14, length);

    const pan = ctx.createStereoPanner();
    // Behind the player means right in the middle, a little to one side.
    pan.pan.value = near ? between(rand(), -0.18, 0.18) : between(rand(), -0.85, 0.85);

    osc.connect(body).connect(gain).connect(pan);
    core.out(pan, 'accent', near ? 0.12 : 0.55);
    osc.start(now);
    wobble.start(now);
    osc.stop(now + length + 0.15);
    wobble.stop(now + length + 0.15);
  }

  /** Slow footsteps that come closer... and suddenly stop. */
  private footsteps(): void {
    const { core } = this;
    const { ctx } = core;
    const count = 6 + Math.floor(rand() * 5);
    const gap = between(rand(), 0.85, 1.05);
    const fromLeft = rand() < 0.5;
    const t0 = ctx.currentTime + 0.1;

    for (let i = 0; i < count; i++) {
      const closeness = (i + 1) / count; // 0 = far, 1 = right here
      const start = t0 + i * gap * (1 - 0.12 * closeness);
      const heavy = i % 2 === 0 ? 1 : 0.85;
      const peak = (0.1 + 0.42 * closeness) * this.level * heavy;

      // The thud of the step.
      const thud = ctx.createOscillator();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(between(rand(), 95, 125), start);
      thud.frequency.exponentialRampToValueAtTime(48, start + 0.16);
      const thudGain = ctx.createGain();
      core.swell(thudGain, start, peak, 0.012, 0.22);
      thud.connect(thudGain);

      // The scuff of the shoe on the boards.
      const scuff = core.noiseSource();
      const dull = ctx.createBiquadFilter();
      dull.type = 'lowpass';
      dull.frequency.value = 350 + 1100 * closeness;
      const scuffGain = ctx.createGain();
      core.swell(scuffGain, start, peak * 0.9, 0.006, 0.11);
      scuff.connect(dull).connect(scuffGain);

      // The steps come from one side and move toward the middle.
      const pan = ctx.createStereoPanner();
      pan.pan.value = (fromLeft ? -1 : 1) * (0.9 - 0.8 * closeness);
      thudGain.connect(pan);
      scuffGain.connect(pan);
      core.out(pan, 'accent', 0.7 - 0.55 * closeness);

      thud.start(start);
      thud.stop(start + 0.3);
      scuff.start(start, core.noiseOffset());
      scuff.stop(start + 0.2);
    }
    // After the last step there is nothing: they simply stop.
  }

  /** Breathing close to one ear, then the other. */
  private breathing(): void {
    const { core } = this;
    const { ctx } = core;
    let t = ctx.currentTime + 0.1;
    const firstLeft = rand() < 0.5;

    // Two breaths in one ear, then two in the other.
    for (let i = 0; i < 4; i++) {
      const left = (i < 2) === firstLeft;
      const inhale = between(rand(), 0.9, 1.3);
      const exhale = between(rand(), 1.2, 1.7);
      const source = core.noiseSource();
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = between(rand(), 380, 620);
      band.Q.value = 0.9;
      const soft = ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 1500;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.22 * this.level, t + inhale);
      gain.gain.linearRampToValueAtTime(0.0001, t + inhale + 0.18);
      gain.gain.linearRampToValueAtTime(0.3 * this.level, t + inhale + 0.18 + 0.35);
      gain.gain.linearRampToValueAtTime(0.0001, t + inhale + 0.18 + exhale);
      const pan = ctx.createStereoPanner();
      pan.pan.value = left ? -0.92 : 0.92;
      source.connect(band).connect(soft).connect(gain).connect(pan);
      core.out(pan, 'accent', 0.08);
      source.start(t, core.noiseOffset());
      source.stop(t + inhale + 0.2 + exhale);
      t += inhale + 0.2 + exhale + between(rand(), 0.15, 0.4);
    }
  }

  /** Whispers that travel from one side to the other. */
  private whisperAcross(): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime;
    const pulses = 6 + Math.floor(rand() * 4);
    const leftToRight = rand() < 0.5;

    const source = core.noiseSource(true);
    const out = ctx.createGain();
    out.gain.value = 0.0001;

    // Two bands of voice colour, like the vowels in a whisper.
    const low = ctx.createBiquadFilter();
    low.type = 'bandpass';
    low.frequency.value = between(rand(), 450, 700);
    low.Q.value = 5;
    const high = ctx.createBiquadFilter();
    high.type = 'bandpass';
    high.frequency.value = between(rand(), 1500, 2300);
    high.Q.value = 6;
    const lowLevel = ctx.createGain();
    lowLevel.gain.value = 0.7;
    const highLevel = ctx.createGain();
    highLevel.gain.value = 0.5;
    source.connect(low).connect(lowLevel).connect(out);
    source.connect(high).connect(highLevel).connect(out);

    const peak = 0.2 * this.level;
    let t = now;
    for (let i = 0; i < pulses; i++) {
      const rise = between(rand(), 0.06, 0.13);
      const hold = between(rand(), 0.09, 0.22);
      out.gain.setValueAtTime(0.0001, t);
      out.gain.linearRampToValueAtTime(peak * between(rand(), 0.6, 1), t + rise);
      out.gain.linearRampToValueAtTime(0.0001, t + rise + hold);
      t += rise + hold + between(rand(), 0.06, 0.16);
    }

    // The voice moves across the whole stereo picture while it whispers.
    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(leftToRight ? -0.95 : 0.95, now);
    pan.pan.linearRampToValueAtTime(leftToRight ? 0.95 : -0.95, t);
    out.connect(pan);
    core.out(pan, 'accent', 0.5);

    source.start(now, core.noiseOffset());
    source.stop(t + 0.1);
  }

  /** A ghostly moan far down the corridor: a voice with vowel colour, sliding down, soaked in echo. */
  private moan(): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime;
    const length = between(rand(), 2.6, 4.2);
    const f0 = between(rand(), 120, 190);

    const voice = ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(f0, now);
    voice.frequency.linearRampToValueAtTime(f0 * 0.74, now + length);
    // A trembling voice.
    const vibrato = ctx.createOscillator();
    vibrato.frequency.value = between(rand(), 4.6, 6);
    const vibratoDepth = ctx.createGain();
    vibratoDepth.gain.value = f0 * 0.03;
    vibrato.connect(vibratoDepth).connect(voice.frequency);

    // The shape of an "oh": three resonances.
    const mix = ctx.createGain();
    for (const [freq, q, level] of [
      [500, 10, 1],
      [850, 12, 0.6],
      [2400, 14, 0.12],
    ] as const) {
      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = freq;
      formant.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = level;
      voice.connect(formant).connect(g).connect(mix);
    }

    // Far away: dull and quiet, with a lot of echo.
    const far = ctx.createBiquadFilter();
    far.type = 'lowpass';
    far.frequency.value = 1500;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.5 * this.level, now + length * 0.4);
    env.gain.linearRampToValueAtTime(0.0001, now + length);
    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.55, 0.55);
    mix.connect(far).connect(env).connect(pan);
    core.out(pan, 'accent', 1);

    voice.start(now);
    vibrato.start(now);
    voice.stop(now + length + 0.1);
    vibrato.stop(now + length + 0.1);
  }

  /** Chains dragged across the floor: a rough scrape with metal links clinking in it. */
  private chainsDragging(): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime;
    const length = between(rand(), 2.6, 3.8);
    const fromLeft = rand() < 0.5;

    // The scrape: rough noise whose loudness stutters.
    const scrape = core.noiseSource();
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = between(rand(), 1800, 3000);
    band.Q.value = 1.1;
    const stutter = ctx.createGain();
    stutter.gain.setValueAtTime(0.0001, now);
    for (let t = 0; t < length; t += between(rand(), 0.05, 0.14)) {
      stutter.gain.linearRampToValueAtTime(between(rand(), 0.02, 0.1) * this.level, now + t);
    }
    stutter.gain.linearRampToValueAtTime(0.0001, now + length);
    scrape.connect(band).connect(stutter);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(fromLeft ? -0.8 : 0.8, now);
    pan.pan.linearRampToValueAtTime(fromLeft ? 0.3 : -0.3, now + length);
    stutter.connect(pan);

    // The links: short, bright, uneven clinks.
    for (let t = 0.1; t < length - 0.2; t += between(rand(), 0.13, 0.4)) {
      const base = between(rand(), 1700, 3400);
      for (const ratio of [1, 1.52, 2.31]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = base * ratio;
        const env = ctx.createGain();
        core.swell(env, now + t, (0.07 / ratio) * between(rand(), 0.5, 1) * this.level, 0.002, 0.12);
        osc.connect(env).connect(pan);
        osc.start(now + t);
        osc.stop(now + t + 0.2);
      }
    }
    core.out(pan, 'accent', 0.45);
    scrape.start(now, core.noiseOffset());
    scrape.stop(now + length + 0.1);
  }

  // ---------- Doors ----------

  /** A door slamming far away in the house. */
  private farSlam(): void {
    this.slam({ close: false });
  }

  /** A door slamming much closer than before. */
  private closeSlam(): void {
    this.slam({ close: true });
  }

  private slam({ close }: { close: boolean }): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime;
    const level = this.level * (close ? 1 : 0.55);

    // The thump: a low tone that drops in pitch.
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(close ? 130 : 115, now);
    thump.frequency.exponentialRampToValueAtTime(34, now + 0.4);
    const thumpGain = ctx.createGain();
    core.swell(thumpGain, now, 0.5 * level, 0.01, 0.65);
    thump.connect(thumpGain);

    // The wood: a burst of dull noise (and, close up, a short sharp crack).
    const wood = core.noiseSource();
    const dull = ctx.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = close ? 900 : 480;
    const woodGain = ctx.createGain();
    core.swell(woodGain, now, 0.4 * level, 0.006, 0.3);
    wood.connect(dull).connect(woodGain);

    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.7, 0.7);
    thumpGain.connect(pan);
    woodGain.connect(pan);

    if (close) {
      const crack = core.noiseSource();
      const sharp = ctx.createBiquadFilter();
      sharp.type = 'bandpass';
      sharp.frequency.value = 1600;
      sharp.Q.value = 0.8;
      const crackGain = ctx.createGain();
      core.swell(crackGain, now, 0.2 * level, 0.002, 0.05);
      crack.connect(sharp).connect(crackGain).connect(pan);
      crack.start(now, core.noiseOffset());
      crack.stop(now + 0.1);
      // The house holds its breath for a moment after a close slam.
      core.duck(0.35, 0.2);
      window.setTimeout(() => core.duck(1, 1.4), 900);
    }
    core.out(pan, 'accent', close ? 0.5 : 1);

    thump.start(now);
    thump.stop(now + 0.8);
    wood.start(now, core.noiseOffset());
    wood.stop(now + 0.5);
  }

  // ---------- Sudden scares ----------

  /** Total silence for a few seconds. Then a sharp, dissonant string sting. */
  private silenceThenSting(): void {
    const { core } = this;
    const silence = between(rand(), SILENCE_SECONDS[0], SILENCE_SECONDS[1]);
    core.hush = true;
    core.duck(0, 0.3);
    this.later(silence, () => {
      if (this.stopped || core.muted) {
        core.hush = false;
        core.duck(1, 0.3);
        return;
      }
      this.sting();
      // The house comes back slowly after the sting.
      this.later(0.15, () => core.duck(1, 2.2));
      this.later(3, () => {
        core.hush = false;
      });
    });
  }

  /** Sharp strings that clash: notes a minor second, a tritone and a major seventh apart. */
  private sting(): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime;
    const root = between(rand(), 520, 760);
    const length = 1.5;

    const sum = ctx.createGain();
    for (const interval of STING_CLUSTER) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const freq = root * semitones(interval);
      osc.frequency.setValueAtTime(freq * 0.97, now);
      // The notes slide upward, like bows pressing hard.
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.25);
      const vibrato = ctx.createOscillator();
      vibrato.frequency.value = between(rand(), 5.5, 7);
      const vibratoDepth = ctx.createGain();
      vibratoDepth.gain.value = freq * 0.012;
      vibrato.connect(vibratoDepth).connect(osc.frequency);
      const g = ctx.createGain();
      g.gain.value = 0.2;
      osc.connect(g).connect(sum);
      osc.start(now);
      vibrato.start(now);
      osc.stop(now + length + 0.1);
      vibrato.stop(now + length + 0.1);
    }

    // String-like colour, and no painful highs.
    const body = ctx.createBiquadFilter();
    body.type = 'bandpass';
    body.frequency.value = 1300;
    body.Q.value = 0.6;
    const soften = ctx.createBiquadFilter();
    soften.type = 'lowpass';
    soften.frequency.value = 4200;
    const env = ctx.createGain();
    // A sharp attack that falls away.
    core.swell(env, now, 0.55, 0.006, length);
    sum.connect(body).connect(soften).connect(env);
    core.out(env, 'ui', 0.55);
  }

  // ---------- A music box ----------

  /** A distant, out-of-tune music box that stops in the middle of a note. */
  private musicBox(): void {
    const { core } = this;
    const { ctx } = core;
    const now = ctx.currentTime + 0.1;
    const notes = 6 + Math.floor(rand() * 6);
    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.5, 0.5);
    // Far away: only the middle of the sound is left.
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1800;
    band.Q.value = 0.7;
    band.connect(pan);
    core.out(pan, 'accent', 1);

    let t = now;
    let drift = 0;
    let step = 0.5;
    for (let i = 0; i < notes; i++) {
      const semis = MUSIC_BOX_PHRASE[i % MUSIC_BOX_PHRASE.length];
      // Out of tune, and sinking lower with every note, as the spring runs down.
      drift -= between(rand(), 4, 9);
      const freq = 440 * semitones(semis) * Math.pow(2, (between(rand(), -30, 30) + drift) / 1200);
      const last = i === notes - 1;
      const ring = last ? 0.18 : 1.1;

      for (const [ratio, level] of [
        [1, 1],
        [2.01, 0.25],
        [4.1, 0.08],
      ] as const) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * ratio;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.13 * level * this.level, t + 0.006);
        if (last) {
          // The last note is cut off, as if the music box was stopped by a hand.
          g.gain.setValueAtTime(0.13 * level * this.level, t + ring);
          g.gain.linearRampToValueAtTime(0.0001, t + ring + 0.03);
        } else {
          g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
        }
        osc.connect(g).connect(band);
        osc.start(t);
        osc.stop(t + ring + 0.1);
      }
      t += step;
      step *= 1.04;
    }
  }
}
