import {
  CHIME_NOTES,
  CHIME_STEP,
  accentGain,
  between,
  creakGap,
  masterGain,
  toneCutoff,
  whisperGap,
} from './soundMath';

/**
 * The sound of the house, made in code with the Web Audio API (there are no audio files):
 * a low wind drone, distant creaks, soft whispers now and then, and a warm chime on success.
 *
 * Browsers only allow sound after the player has clicked or pressed a key, so `start()` is
 * called from the first user gesture. Nothing plays before that.
 */
export class Ambience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private tone: BiquadFilterNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted = false;
  private calm = false;
  private timers: number[] = [];

  /** Creates the sound. Call it from a click, tap or key press. Calling it again does nothing. */
  start(): void {
    if (this.ctx || typeof window === 'undefined') return;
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

    this.noise = makeNoise(ctx, 3);
    this.startWind(ctx);
    this.startDrone(ctx);
    this.applyLevels();
    void ctx.resume();

    this.scheduleCreak();
    this.scheduleWhisper();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyLevels();
  }

  setCalm(calm: boolean): void {
    this.calm = calm;
    this.applyLevels();
  }

  /** A warm chime for success: three soft bell notes rising. */
  chime(): void {
    const ctx = this.ctx;
    if (!ctx || !this.tone || this.muted) return;
    const peak = 0.16 * (this.calm ? 0.6 : 1);
    const now = ctx.currentTime;

    CHIME_NOTES.forEach((freq, i) => {
      const start = now + i * CHIME_STEP;
      // A bell is the note plus quieter, higher partials that fade faster.
      for (const [ratio, level, decay] of [
        [1, 1, 2.6],
        [2, 0.3, 1.6],
        [2.76, 0.12, 1.0],
      ] as const) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq * ratio;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peak * level, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
        osc.connect(gain).connect(this.tone!);
        osc.start(start);
        osc.stop(start + decay + 0.1);
      }
    });
  }

  /** Stops everything. */
  dispose(): void {
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];
    void this.ctx?.close();
    this.ctx = null;
  }

  // ---------- Levels ----------

  private applyLevels(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.tone) return;
    const now = ctx.currentTime;
    // Short ramps so switching mute or Calm mode never clicks.
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(masterGain(this.muted, this.calm), now, 0.25);
    this.tone.frequency.setTargetAtTime(toneCutoff(this.calm), now, 0.4);
  }

  // ---------- Always-on layers ----------

  /** Low wind: filtered noise whose brightness and loudness drift slowly. */
  private startWind(ctx: AudioContext): void {
    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.8;

    const level = ctx.createGain();
    level.gain.value = 0.34;

    // Two very slow wobbles: one moves the filter, the other the loudness.
    const sweep = ctx.createOscillator();
    sweep.frequency.value = 0.07;
    const sweepDepth = ctx.createGain();
    sweepDepth.gain.value = 150;
    sweep.connect(sweepDepth).connect(filter.frequency);

    const swell = ctx.createOscillator();
    swell.frequency.value = 0.045;
    const swellDepth = ctx.createGain();
    swellDepth.gain.value = 0.12;
    swell.connect(swellDepth).connect(level.gain);

    source.connect(filter).connect(level).connect(this.tone!);
    source.start();
    sweep.start();
    swell.start();
  }

  /** A very low hum under the wind: two soft tones that beat slowly against each other. */
  private startDrone(ctx: AudioContext): void {
    for (const [freq, detune, level] of [
      [55, 0, 0.1],
      [55, 7, 0.08],
      [82.4, -5, 0.04],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain).connect(this.tone!);
      osc.start();
    }
  }

  // ---------- Now and then ----------

  private later(seconds: number, action: () => void): void {
    const id = window.setTimeout(action, seconds * 1000);
    this.timers.push(id);
  }

  private scheduleCreak(): void {
    const [min, max] = creakGap(this.calm);
    this.later(between(Math.random(), min, max), () => {
      this.creak();
      this.scheduleCreak();
    });
  }

  private scheduleWhisper(): void {
    const [min, max] = whisperGap(this.calm);
    this.later(between(Math.random(), min, max), () => {
      this.whisper();
      this.scheduleWhisper();
    });
  }

  private canPlayAccent(): boolean {
    return Boolean(this.ctx && this.tone) && !this.muted && !document.hidden;
  }

  /** A distant creak, like an old door or a floorboard far away in the house. */
  private creak(): void {
    if (!this.canPlayAccent()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const length = between(Math.random(), 0.9, 1.9);
    const start = between(Math.random(), 85, 150);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(start, now);
    osc.frequency.linearRampToValueAtTime(start * between(Math.random(), 0.8, 1.35), now + length);

    // A fast, uneven wobble makes the wood sound rough.
    const wobble = ctx.createOscillator();
    wobble.frequency.value = between(Math.random(), 9, 17);
    const wobbleDepth = ctx.createGain();
    wobbleDepth.gain.value = 9;
    wobble.connect(wobbleDepth).connect(osc.frequency);

    const body = ctx.createBiquadFilter();
    body.type = 'bandpass';
    body.frequency.value = between(Math.random(), 350, 800);
    body.Q.value = 7;

    const gain = ctx.createGain();
    const peak = 0.07 * accentGain(this.calm);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);

    const pan = ctx.createStereoPanner();
    pan.pan.value = between(Math.random(), -0.8, 0.8);

    osc.connect(body).connect(gain).connect(pan).connect(this.tone!);
    osc.start(now);
    wobble.start(now);
    osc.stop(now + length + 0.1);
    wobble.stop(now + length + 0.1);
  }

  /** A soft whisper: breathy noise with two vowel-like bands, in a few quick "sh" pulses. */
  private whisper(): void {
    if (!this.canPlayAccent() || !this.noise) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const pulses = 3 + Math.floor(Math.random() * 3);
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() < 0.5 ? between(Math.random(), -0.9, -0.4) : between(Math.random(), 0.4, 0.9);

    const source = ctx.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;

    const out = ctx.createGain();
    out.gain.value = 0.0001;

    // Two bands of "voice" colour.
    const low = ctx.createBiquadFilter();
    low.type = 'bandpass';
    low.frequency.value = between(Math.random(), 450, 700);
    low.Q.value = 5;
    const high = ctx.createBiquadFilter();
    high.type = 'bandpass';
    high.frequency.value = between(Math.random(), 1500, 2300);
    high.Q.value = 6;
    const lowLevel = ctx.createGain();
    lowLevel.gain.value = 0.7;
    const highLevel = ctx.createGain();
    highLevel.gain.value = 0.5;

    source.connect(low).connect(lowLevel).connect(out);
    source.connect(high).connect(highLevel).connect(out);
    out.connect(pan).connect(this.tone!);

    const peak = 0.11 * accentGain(this.calm);
    let t = now;
    for (let i = 0; i < pulses; i++) {
      const rise = between(Math.random(), 0.06, 0.12);
      const hold = between(Math.random(), 0.08, 0.18);
      out.gain.setValueAtTime(0.0001, t);
      out.gain.linearRampToValueAtTime(peak * between(Math.random(), 0.6, 1), t + rise);
      out.gain.linearRampToValueAtTime(0.0001, t + rise + hold);
      t += rise + hold + between(Math.random(), 0.05, 0.14);
    }
    source.start(now, Math.random() * 2);
    source.stop(t + 0.1);
  }
}

/** A buffer of white noise, `seconds` long. */
function makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** The one sound engine of the game. */
export const ambience = new Ambience();
