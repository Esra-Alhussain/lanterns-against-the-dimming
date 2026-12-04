import { INTRO_SLIDES } from '../scenes/introSlides';
import { SPEECH_FALLBACK, narrationVolume, pickVoiceName } from './introMath';

export interface NarrationOptions {
  /** Sound is muted: nothing is spoken. */
  muted: boolean;
  /** Calm mode: the voice is softer. */
  calm: boolean;
  /** The voice starts. */
  onStart?: () => void;
  /** The voice ends (or fails, or is stopped). */
  onEnd?: () => void;
}

/** The address of a narration file (the files are in public/audio/). */
export function narrationUrl(index: number, baseUrl: string = import.meta.env.BASE_URL): string {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${base}audio/narration-${index + 1}.wav`;
}

/**
 * The storyteller of the intro: reads each caption in a low, eerie voice.
 *
 * It plays the pre-made narration files (a deep voice with echo, made by
 * scripts/make-narration.mjs). If a file cannot be played, it falls back to the browser's own
 * speech, with a low pitch and a slow rate. Muted means no voice. Calm mode makes it softer.
 */
export class Narrator {
  private audio: HTMLAudioElement | null = null;
  /** Makes sure an old voice cannot call back after a newer one has begun. */
  private turn = 0;

  play(index: number, options: NarrationOptions): void {
    this.stop();
    if (options.muted) return;
    const turn = ++this.turn;
    const finish = () => {
      if (turn === this.turn) options.onEnd?.();
    };

    const audio = new Audio(narrationUrl(index));
    this.audio = audio;
    audio.volume = narrationVolume(options.calm);
    audio.addEventListener('ended', finish);
    audio.addEventListener('error', () => {
      if (turn === this.turn) this.speak(INTRO_SLIDES[index]?.text ?? '', turn, options);
    });
    audio
      .play()
      .then(() => {
        if (turn === this.turn) options.onStart?.();
      })
      .catch(() => {
        if (turn === this.turn) this.speak(INTRO_SLIDES[index]?.text ?? '', turn, options);
      });
  }

  /** The fallback: the browser's own voice, pitched down and slowed. */
  private speak(text: string, turn: number, options: NarrationOptions): void {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth || !text) {
      if (turn === this.turn) options.onEnd?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const name = pickVoiceName(voices);
    const voice = voices.find((v) => v.name === name);
    if (voice) utterance.voice = voice;
    utterance.pitch = SPEECH_FALLBACK.pitch;
    utterance.rate = SPEECH_FALLBACK.rate;
    utterance.volume = narrationVolume(options.calm);
    utterance.onstart = () => {
      if (turn === this.turn) options.onStart?.();
    };
    utterance.onend = () => {
      if (turn === this.turn) options.onEnd?.();
    };
    utterance.onerror = utterance.onend;
    synth.cancel();
    synth.speak(utterance);
  }

  /** Stops the voice at once. */
  stop(): void {
    this.turn++;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
      this.audio = null;
    }
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }
}
