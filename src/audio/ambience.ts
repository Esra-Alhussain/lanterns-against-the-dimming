import {
  CHAIN_CLINK_MS,
  CHIME_NOTES,
  CHIME_STEP,
  CLOCK_TICK_MS,
  GUST_GAP,
  HEARTBEAT_MS,
  accentGain,
  between,
  clinksAllowed,
  creakGap,
  masterGain,
  slamGap,
  toneCutoff,
  whisperGap,
} from './soundMath';

const rand = Math.random;

/**
 * The sound of the house, made in code with the Web Audio API (there are no audio files):
 *
 *  - always on: a low drone and wind that gusts, rising and falling
 *  - now and then: wooden creaks, distant door slams, soft whispers
 *  - a far-away ticking clock
 *  - a faint heartbeat while the light is near a locked door, and chain clinks while the chains shake
 *  - a moth-wing flutter when Ember moves, a page-flip when the Spellbook changes, a chime on success
 *
 * Browsers only allow sound after the player has clicked or pressed a key, so `start()` is called
 * from the first user gesture. Everything begins right away after that.
 */
export class Ambience {
  private ctx: AudioContext | null = null;
  private tone: BiquadFilterNode | null = null;
  private master: GainNode | null = null;
  private wet: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private gust: { gain: GainNode; filter: BiquadFilterNode } | null = null;
  private muted = false;
  private calm = false;
  private nearLockedDoor = false;
  private chainsShaking = false;
  private timers = new Set<number>();
  private heartbeat = 0;
  private clinks = 0;
  private clock = 0;

  /** True once the sound is running. */
  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  /** Creates the sound and starts the always-on layers. Safe to call many times. */
  start(): void {
    if (typeof window === 'undefined') return;
    if (this.ctx) {
      // A later gesture can wake a context the browser kept asleep.
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Context =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;

    const ctx = new Context();
    this.ctx = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = toneCutoff(this.calm);
    this.tone.connect(this.master);
    this.master.connect(ctx.destination);

    // A little room echo, so creaks and slams sound far away.
    const reverb = ctx.createConvolver();
    reverb.buffer = makeRoom(ctx, 2.4);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0.55;
    this.wet.connect(reverb).connect(this.tone);

    this.noise = makeNoise(ctx, 3);
    this.startDrone(ctx);
    this.startWind(ctx);
    this.applyLevels();
    void ctx.resume();

    // The first sounds come soon after the click, not half a minute later.
    this.later(0.6, () => this.gustNow());
    this.later(between(rand(), 1.5, 3), () => this.creak());
    this.later(between(rand(), 4.5, 7), () => this.whisper());
    this.later(between(rand(), 9, 13), () => this.slam());
    this.scheduleGust();
    this.scheduleCreak();
    this.scheduleSlam();
    this.scheduleWhisper();
    this.clock = window.setInterval(() => this.tick(), CLOCK_TICK_MS);

    if (this.nearLockedDoor) this.setNearLockedDoor(true);
    if (this.chainsShaking) this.setChainsShaking(true);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyLevels();
  }

  setCalm(calm: boolean): void {
    this.calm = calm;
    this.applyLevels();
  }

  /** A faint heartbeat while the lantern light is near a locked door. */
  setNearLockedDoor(near: boolean): void {
    this.nearLockedDoor = near;
    window.clearInterval(this.heartbeat);
    this.heartbeat = 0;
    if (near && this.ctx) {
      this.beat();
      this.heartbeat = window.setInterval(() => this.beat(), HEARTBEAT_MS);
    }
  }

  /** Chain clinks, while locked chains are shaking in the light. */
  setChainsShaking(shaking: boolean): void {
    this.chainsShaking = shaking;
    window.clearInterval(this.clinks);
    this.clinks = 0;
    if (shaking && this.ctx && clinksAllowed(this.calm)) {
      this.clink();
      this.clinks = window.setInterval(() => this.clink(), CHAIN_CLINK_MS);
    }
  }

  /** A warm chime for success: three soft bell notes rising. */
  chime(): void {
    const ctx = this.ctx;
    if (!ctx || !this.tone || this.muted) return;
    const peak = 0.2 * (this.calm ? 0.6 : 1);
    const now = ctx.currentTime;

    CHIME_NOTES.forEach((freq, i) => {
      const start = now + i * CHIME_STEP;
      // A bell is the note plus quieter, higher partials that fade faster.
      for (const [ratio, level, decay] of [
        [1, 1, 2.8],
        [2, 0.3, 1.7],
        [2.76, 0.12, 1.1],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq * ratio;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peak * level, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
        osc.connect(gain);
        this.out(gain, 0.25);
        osc.start(start);
        osc.stop(start + decay + 0.1);
      }
    });
  }

  /** Soft moth wings: a quick, airy flutter. */
  flutter(): void {
    if (!this.canPlay() || !this.noise) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const length = 0.5;

    const source = ctx.createBufferSource();
    source.buffer = this.noise;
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
    const peak = 0.1 * accentGain(this.calm);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + length);

    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.6, 0.6);

    source.connect(band).connect(beat).connect(env).connect(pan);
    this.out(pan, 0.1);
    source.start(now, rand() * 2);
    flap.start(now);
    source.stop(now + length + 0.05);
    flap.stop(now + length + 0.05);
  }

  /** A page turning: a short, papery whoosh. */
  pageFlip(): void {
    if (!this.canPlay() || !this.noise) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    for (const [offset, level] of [
      [0, 1],
      [0.13, 0.45],
    ] as const) {
      const start = now + offset;
      const source = ctx.createBufferSource();
      source.buffer = this.noise;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 0.9;
      band.frequency.setValueAtTime(1300, start);
      band.frequency.exponentialRampToValueAtTime(4800, start + 0.2);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.16 * level * accentGain(this.calm), start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      source.connect(band).connect(env);
      this.out(env, 0.12);
      source.start(start, rand() * 2);
      source.stop(start + 0.3);
    }
  }

  /** Stops everything. */
  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers.clear();
    window.clearInterval(this.heartbeat);
    window.clearInterval(this.clinks);
    window.clearInterval(this.clock);
    void this.ctx?.close();
    this.ctx = null;
  }

  // ---------- Routing and levels ----------

  /** Sends a sound to the speakers, with `echo` (0 to 1) of it also going through the room echo. */
  private out(node: AudioNode, echo: number): void {
    node.connect(this.tone!);
    if (echo > 0 && this.wet) {
      const send = this.ctx!.createGain();
      send.gain.value = echo;
      node.connect(send).connect(this.wet);
    }
  }

  private applyLevels(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.tone) return;
    const now = ctx.currentTime;
    // Short ramps so switching mute or Calm mode never clicks.
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(masterGain(this.muted, this.calm), now, 0.2);
    this.tone.frequency.setTargetAtTime(toneCutoff(this.calm), now, 0.4);
    if (this.chainsShaking) this.setChainsShaking(true);
  }

  private canPlay(): boolean {
    return Boolean(this.ctx && this.tone) && !this.muted && !document.hidden;
  }

  private later(seconds: number, action: () => void): void {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      action();
    }, seconds * 1000);
    this.timers.add(id);
  }

  // ---------- Always on ----------

  /** A constant low hum: three soft tones that beat slowly against each other. */
  private startDrone(ctx: AudioContext): void {
    const level = ctx.createGain();
    level.gain.value = 1;
    // The hum swells and fades very slowly.
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.09;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.25;
    swell.connect(swellDepth).connect(level.gain);
    swell.start();

    for (const [freq, detune, gain] of [
      [55, 0, 0.17],
      [55, 8, 0.13],
      [82.4, -6, 0.08],
      [110.2, 4, 0.035],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = gain;
      osc.connect(g).connect(level);
      osc.start();
    }
    level.connect(this.tone!);
  }

  /** Wind: a steady low rush, plus a second layer that gusts (rises and falls). */
  private startWind(ctx: AudioContext): void {
    const base = ctx.createBufferSource();
    base.buffer = this.noise;
    base.loop = true;
    const baseFilter = ctx.createBiquadFilter();
    baseFilter.type = 'lowpass';
    baseFilter.frequency.value = 320;
    const baseLevel = ctx.createGain();
    baseLevel.gain.value = 0.34;
    const drift = ctx.createOscillator();
    drift.frequency.value = 0.06;
    const driftDepth = ctx.createGain();
    driftDepth.gain.value = 130;
    drift.connect(driftDepth).connect(baseFilter.frequency);
    base.connect(baseFilter).connect(baseLevel).connect(this.tone!);
    base.start();
    drift.start();

    const gustSource = ctx.createBufferSource();
    gustSource.buffer = this.noise;
    gustSource.loop = true;
    const gustFilter = ctx.createBiquadFilter();
    gustFilter.type = 'bandpass';
    gustFilter.frequency.value = 400;
    gustFilter.Q.value = 0.7;
    const gustGain = ctx.createGain();
    gustGain.gain.value = 0.02;
    gustSource.connect(gustFilter).connect(gustGain).connect(this.tone!);
    gustSource.start(0, 1);
    this.gust = { gain: gustGain, filter: gustFilter };
  }

  /** One gust: the wind rises over a couple of seconds and then falls away. */
  private gustNow(): void {
    if (!this.ctx || !this.gust) return;
    const now = this.ctx.currentTime;
    const rise = between(rand(), 1.4, 3);
    const fall = between(rand(), 2, 4.5);
    const peak = between(rand(), 0.22, 0.5) * (this.calm ? 0.6 : 1);
    const { gain, filter } = this.gust;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(peak, now + rise);
    gain.gain.linearRampToValueAtTime(0.02, now + rise + fall);
    filter.frequency.cancelScheduledValues(now);
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.linearRampToValueAtTime(between(rand(), 800, 1300), now + rise);
    filter.frequency.linearRampToValueAtTime(360, now + rise + fall);
  }

  private scheduleGust(): void {
    this.later(between(rand(), GUST_GAP[0], GUST_GAP[1]), () => {
      this.gustNow();
      this.scheduleGust();
    });
  }

  /** A far-away clock: a soft tick and a lower tock, once a second. */
  private tick(): void {
    if (!this.canPlay() || !this.noise) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    this.clockPhase = !this.clockPhase;
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = this.clockPhase ? 1900 : 1400;
    band.Q.value = 4;
    const env = ctx.createGain();
    const peak = 0.07 * (this.calm ? 0.4 : 1);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    source.connect(band).connect(env);
    this.out(env, 0.7);
    source.start(now, rand() * 2);
    source.stop(now + 0.1);
  }

  private clockPhase = false;

  // ---------- Now and then ----------

  private scheduleCreak(): void {
    const [min, max] = creakGap(this.calm);
    this.later(between(rand(), min, max), () => {
      this.creak();
      this.scheduleCreak();
    });
  }

  private scheduleSlam(): void {
    const [min, max] = slamGap(this.calm);
    this.later(between(rand(), min, max), () => {
      this.slam();
      this.scheduleSlam();
    });
  }

  private scheduleWhisper(): void {
    const [min, max] = whisperGap(this.calm);
    this.later(between(rand(), min, max), () => {
      this.whisper();
      this.scheduleWhisper();
    });
  }

  /** A wooden creak, like an old floorboard or door hinge somewhere in the house. */
  private creak(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const length = between(rand(), 0.8, 2);
    const start = between(rand(), 80, 160);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(start, now);
    osc.frequency.linearRampToValueAtTime(start * between(rand(), 0.75, 1.45), now + length);

    // A fast, uneven wobble makes the wood sound rough.
    const wobble = ctx.createOscillator();
    wobble.frequency.value = between(rand(), 8, 18);
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = 11;
    wobble.connect(wobbleDepth).connect(osc.frequency);

    const body = ctx.createBiquadFilter();
    body.type = 'bandpass';
    body.frequency.value = between(rand(), 320, 900);
    body.Q.value = 7;

    const gain = ctx.createGain();
    const peak = 0.12 * accentGain(this.calm);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.85, 0.85);

    osc.connect(body).connect(gain).connect(pan);
    this.out(pan, 0.5);
    osc.start(now);
    wobble.start(now);
    osc.stop(now + length + 0.1);
    wobble.stop(now + length + 0.1);
  }

  /** A door slamming far away: a low thump, a burst of rumble, and a long echo. */
  private slam(): void {
    if (!this.canPlay() || !this.noise) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const level = accentGain(this.calm);

    // The thump: a low tone that drops in pitch.
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(115, now);
    thump.frequency.exponentialRampToValueAtTime(38, now + 0.35);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.4 * level, now + 0.012);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    thump.connect(thumpGain);

    // The wood: a short burst of dull noise.
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    const dull = ctx.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = 480;
    const woodGain = ctx.createGain();
    woodGain.gain.setValueAtTime(0.0001, now);
    woodGain.gain.linearRampToValueAtTime(0.32 * level, now + 0.008);
    woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    source.connect(dull).connect(woodGain);

    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.7, 0.7);
    thumpGain.connect(pan);
    woodGain.connect(pan);
    this.out(pan, 1);

    thump.start(now);
    source.start(now, rand() * 2);
    thump.stop(now + 0.7);
    source.stop(now + 0.4);
  }

  /** A soft whisper: breathy noise with two vowel-like bands, in a few quick "sh" pulses. */
  private whisper(): void {
    if (!this.canPlay() || !this.noise) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const pulses = 3 + Math.floor(rand() * 4);
    const pan = ctx.createStereoPanner();
    pan.pan.value = rand() < 0.5 ? between(rand(), -0.9, -0.4) : between(rand(), 0.4, 0.9);

    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;

    const out = ctx.createGain();
    out.gain.value = 0.0001;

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
    out.connect(pan);
    this.out(pan, 0.6);

    const peak = 0.16 * accentGain(this.calm);
    let t = now;
    for (let i = 0; i < pulses; i++) {
      const rise = between(rand(), 0.06, 0.13);
      const hold = between(rand(), 0.08, 0.2);
      out.gain.setValueAtTime(0.0001, t);
      out.gain.linearRampToValueAtTime(peak * between(rand(), 0.6, 1), t + rise);
      out.gain.linearRampToValueAtTime(0.0001, t + rise + hold);
      t += rise + hold + between(rand(), 0.05, 0.15);
    }
    source.start(now, rand() * 2);
    source.stop(t + 0.1);
  }

  // ---------- Near a locked door ----------

  /** One heartbeat: a low "lub" and a softer "dub". */
  private beat(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const level = this.calm ? 0.45 : 1;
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
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(peak * level, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(env);
      this.out(env, 0);
      osc.start(start);
      osc.stop(start + 0.3);
    }
  }

  /** A short metal clink of a chain: a few quick, bright taps. */
  private clink(): void {
    if (!this.canPlay() || !this.noise || !clinksAllowed(this.calm)) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const taps = 2 + Math.floor(rand() * 3);
    const pan = ctx.createStereoPanner();
    pan.pan.value = between(rand(), -0.5, 0.5);
    pan.connect(this.tone!);
    for (let i = 0; i < taps; i++) {
      const start = now + i * between(rand(), 0.04, 0.09);
      const base = between(rand(), 1800, 3400);
      // Metal rings with notes that do not fit together.
      for (const ratio of [1, 1.52, 2.31]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = base * ratio;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime((0.06 / ratio) * between(rand(), 0.6, 1), start + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
        osc.connect(env).connect(pan);
        osc.start(start);
        osc.stop(start + 0.14);
      }
    }
    const send = ctx.createGain();
    send.gain.value = 0.3;
    pan.connect(send).connect(this.wet!);
  }
}

/** A buffer of white noise, `seconds` long. */
function makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  return buffer;
}

/** A made-up room: noise that fades away, so sounds ring out like in a big empty house. */
function makeRoom(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      data[i] = (rand() * 2 - 1) * Math.pow(1 - i / length, 2.6);
    }
  }
  return buffer;
}

/** The one sound engine of the game. */
export const ambience = new Ambience();
