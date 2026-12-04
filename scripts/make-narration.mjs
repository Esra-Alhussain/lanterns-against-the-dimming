#!/usr/bin/env node
/**
 * Makes the spooky narration of the intro: public/audio/narration-1.wav ... narration-4.wav,
 * and src/audio/narrationData.ts (how long each one is).
 *
 * How: Windows' built-in voice (Microsoft David) reads each caption slowly. The voice is then
 * made low and eerie in code:
 *   - played back slower, which also lowers the pitch
 *   - doubled with a second, even deeper copy, like a ghost speaking underneath
 *   - dulled (the sharp high sounds are cut), as if heard from far away
 *   - soaked in a hollow echo
 *
 * Run it on Windows (it needs the system voice):   node scripts/make-narration.mjs
 * The files are committed, so nobody needs to run this to play the game.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// The captions. They must match src/scenes/introSlides.ts (a test checks this).
const CAPTIONS = [
  'Once, the city glowed all night long.',
  'Then the Dimming came. It swallows every light it touches.',
  'Only one light was left: the old lantern workshop.',
  'Lanterns can push it back. But first, you must learn how they are made.',
];

const VOICE = 'Microsoft David Desktop';
const SPEECH_RATE = -2; // a little slower than normal (range -10 to 10)
const SPEAK_RATE_HZ = 22050;
/** Played back at this share of the speed: lower and slower. */
const SLOWDOWN = 0.78;
const OUT_DIR = 'public/audio';

function synthesize(text, file) {
  const script = `
    Add-Type -AssemblyName System.Speech
    $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $s.SelectVoice('${VOICE}')
    $s.Rate = ${SPEECH_RATE}
    $s.Volume = 100
    $format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(${SPEAK_RATE_HZ}, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
    $s.SetOutputToWaveFile($env:NARRATION_FILE, $format)
    $s.Speak($env:NARRATION_TEXT)
    $s.Dispose()
  `;
  execFileSync('powershell', ['-NoProfile', '-Command', script], {
    env: { ...process.env, NARRATION_FILE: file, NARRATION_TEXT: text },
    stdio: 'inherit',
  });
}

/** Reads the samples of a 16-bit mono PCM WAV file, as numbers from -1 to 1. */
function readWav(file) {
  const buf = fs.readFileSync(file);
  let pos = 12;
  let rate = SPEAK_RATE_HZ;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4);
    const size = buf.readUInt32LE(pos + 4);
    if (id === 'fmt ') rate = buf.readUInt32LE(pos + 12);
    if (id === 'data') {
      const end = Math.min(buf.length, pos + 8 + size);
      const samples = new Float32Array((end - pos - 8) >> 1);
      for (let i = 0; i < samples.length; i++) samples[i] = buf.readInt16LE(pos + 8 + i * 2) / 32768;
      return { samples, rate };
    }
    pos += 8 + size + (size & 1);
  }
  throw new Error(`No sound data in ${file}`);
}

function writeWav(file, samples, rate) {
  const data = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, data]));
}

/** Stretches a sound to `factor` times its length (linear blend between samples). */
function stretch(samples, factor) {
  const out = new Float32Array(Math.floor(samples.length * factor));
  for (let i = 0; i < out.length; i++) {
    const at = i / factor;
    const i0 = Math.floor(at);
    const t = at - i0;
    out[i] = samples[i0] * (1 - t) + (samples[Math.min(i0 + 1, samples.length - 1)] ?? 0) * t;
  }
  return out;
}

/** Cuts the high sounds: a running average, repeated. */
function dull(samples, rate, cutoff) {
  const a = 1 - Math.exp((-2 * Math.PI * cutoff) / rate);
  const out = new Float32Array(samples);
  for (let pass = 0; pass < 2; pass++) {
    let y = 0;
    for (let i = 0; i < out.length; i++) {
      y += a * (out[i] - y);
      out[i] = y;
    }
  }
  return out;
}

/** A hollow room: four echoing loops and two smearing loops (a classic simple reverb). */
function echo(samples, rate, wet) {
  const scale = rate / 44100;
  const combs = [1557, 1617, 1491, 1422, 1277, 1356].map((d) => ({ buf: new Float32Array(Math.floor(d * 2.2 * scale)), at: 0 }));
  const feedback = 0.82;
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    for (const c of combs) {
      const delayed = c.buf[c.at];
      sum += delayed;
      c.buf[c.at] = samples[i] + delayed * feedback;
      c.at = (c.at + 1) % c.buf.length;
    }
    out[i] = samples[i] * (1 - wet) + (sum / combs.length) * wet * 3;
  }
  return out;
}

function mix(a, b, bGain) {
  const out = new Float32Array(Math.max(a.length, b.length));
  for (let i = 0; i < out.length; i++) out[i] = (a[i] ?? 0) + (b[i] ?? 0) * bGain;
  return out;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'narration-'));
const durations = [];

CAPTIONS.forEach((text, i) => {
  const raw = path.join(tmp, `raw-${i + 1}.wav`);
  synthesize(text, raw);
  const { samples, rate } = readWav(raw);

  // The voice, one tone lower: the same samples, played at a lower speed.
  const lowRate = Math.round(rate * SLOWDOWN);
  const main = samples;
  // The ghost under it: a hair slower, so it beats against the voice and drifts like a second speaker.
  const ghost = stretch(samples, 1.05);
  let voice = mix(main, ghost, 0.5);
  voice = dull(voice, lowRate, 3000);
  // A long tail so the echo can fade away.
  const padded = new Float32Array(voice.length + Math.floor(lowRate * 1.2));
  padded.set(voice);
  let out = echo(padded, lowRate, 0.38);

  // Fade in and out, and set the loudness (a little below the top, to be safe).
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? 0.8 / peak : 1;
  const fade = Math.floor(lowRate * 0.04);
  out = out.map((v, k) => {
    const edge = Math.min(1, k / fade, (out.length - k) / fade);
    return v * gain * edge;
  });

  const file = path.join(OUT_DIR, `narration-${i + 1}.wav`);
  writeWav(file, out, lowRate);
  const seconds = out.length / lowRate;
  durations.push(Math.round(seconds * 1000));
  console.log(`${file}: ${seconds.toFixed(1)} s, ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
});

fs.writeFileSync(
  'src/audio/narrationData.ts',
  `// Made by scripts/make-narration.mjs. Do not edit by hand.
/** How long each narration is, in milliseconds (the echo tail included). */
export const NARRATION_MS = [${durations.join(', ')}];
`,
);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Done.');
