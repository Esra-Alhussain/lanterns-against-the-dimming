import { between, masterGain, toneCutoff } from './soundMath';

export type Bus = 'atmos' | 'accent' | 'ui';

/**
 * The shared Web Audio setup: one place where every sound ends up, with a big dark room
 * echo and a limiter, so nothing can ever be painfully loud.
 *
 *   sounds -> bus (atmos / accent / ui) -> tone -> master -> limiter -> speakers
 *                       \-> echo (big empty room) -> bus -> ...
 */
export class SoundCore {
  readonly noise: AudioBuffer;
  /** Lowpass: calm mode closes it so the sound is dull and soft. */
  readonly tone: BiquadFilterNode;
  readonly master: GainNode;
  private readonly buses: Record<Bus, GainNode>;
  /** The echo comes back through its own gain, so total silence can cut it too. */
  private readonly echoReturn: GainNode;
  private readonly echoIn: GainNode;

  muted = false;
  calm = false;
  /** 1 = scariest, 0 = calm (follows the Darkness meter). */
  fear = 1;
  /** While true, no new "now and then" sounds start (silence before a sting, and after a success). */
  hush = false;
  /** True while the intro plays. The intro has its own sounds, so the random ones keep quiet. */
  intro = false;

  constructor(readonly ctx: AudioContext) {
    this.noise = makeNoise(ctx, 4);

    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = toneCutoff(false);

    this.master = ctx.createGain();
    this.master.gain.value = 0;

    // The limiter: loud peaks are squashed hard, so even a sting cannot hurt.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.knee.value = 3;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.22;

    this.tone.connect(this.master).connect(limiter).connect(ctx.destination);

    const makeBus = () => {
      const g = ctx.createGain();
      g.gain.value = 1;
      g.connect(this.tone);
      return g;
    };
    this.buses = { atmos: makeBus(), accent: makeBus(), ui: makeBus() };

    // A huge, dark, empty hallway.
    const reverb = ctx.createConvolver();
    reverb.buffer = makeHall(ctx, 5);
    this.echoIn = ctx.createGain();
    this.echoIn.gain.value = 1;
    this.echoReturn = ctx.createGain();
    this.echoReturn.gain.value = 0.8;
    this.echoIn.connect(reverb).connect(this.echoReturn).connect(this.tone);
  }

  /** Sends a sound to a bus. `echo` (0 to 1) is how much of it also goes through the big room. */
  out(node: AudioNode, bus: Bus, echo = 0.4): void {
    node.connect(this.buses[bus]);
    if (echo > 0) {
      const send = this.ctx.createGain();
      send.gain.value = echo;
      node.connect(send).connect(this.echoIn);
    }
  }

  /** Sets master loudness and brightness from the mute and Calm settings. */
  applyLevels(): void {
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(masterGain(this.muted, this.calm), now, 0.2);
    this.tone.frequency.setTargetAtTime(toneCutoff(this.calm), now, 0.4);
  }

  /** Brings the atmosphere and accents (and the echo) to `level` (0 = total silence). */
  duck(level: number, seconds: number): void {
    const now = this.ctx.currentTime;
    for (const gain of [this.buses.atmos.gain, this.buses.accent.gain, this.echoReturn.gain]) {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(gain === this.echoReturn.gain ? level * 0.8 : level, now, seconds / 3);
    }
  }

  /** True when a "now and then" sound may start. */
  canAccent(): boolean {
    return !this.muted && !this.hush && !document.hidden;
  }

  /** A looping-free noise source that starts at a random place, so every use sounds different. */
  noiseSource(loop = false): AudioBufferSourceNode {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = loop;
    return source;
  }

  /** A random start place inside the noise buffer, in seconds. */
  noiseOffset(): number {
    return between(Math.random(), 0, this.noise.duration - 1.5);
  }

  /** A volume envelope: quick rise to `peak`, then a smooth fall to silence. */
  swell(gain: GainNode, start: number, peak: number, rise: number, fall: number): void {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), start + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + rise + fall);
  }
}

/** A buffer of white noise, `seconds` long. */
function makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/**
 * A huge empty hall: noise that fades away slowly, with the bright part fading faster than the
 * dark part, so the echo sounds deep and cold.
 */
function makeHall(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const fade = Math.pow(1 - t, 2.2);
      // A running average darkens the noise more and more toward the end.
      const smooth = 0.25 + 0.7 * t;
      low += (Math.random() * 2 - 1 - low) * (1 - smooth);
      data[i] = low * fade * 1.6;
    }
  }
  return buffer;
}
