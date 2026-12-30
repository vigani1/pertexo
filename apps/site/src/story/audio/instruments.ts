import { runningMixer } from './mixer.ts';

/** A MIDI note as a frequency. */
export const frequencyOf = (note: number) => 440 * 2 ** ((note - 69) / 12);

export const later = (seconds: number, play: () => void) =>
  setTimeout(play, seconds * 1000);

export interface Tone {
  readonly volume: number;
  readonly duration: number;
  readonly wave?: OscillatorType;
  /** How many semitones it glides. */
  readonly slide?: number;
  /** From -1, on the left, to 1. */
  readonly pan?: number;
  /** Stays loud while the voice speaks. */
  readonly isDry?: boolean;
}

export function tone(
  note: number,
  { volume, duration, wave = 'sine', slide = 0, pan = 0, isDry = false }: Tone,
) {
  const mixer = runningMixer();
  if (!mixer) return;
  const { context } = mixer;
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const panner = context.createStereoPanner();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequencyOf(note), now);
  if (slide !== 0)
    oscillator.frequency.exponentialRampToValueAtTime(
      frequencyOf(note + slide),
      now + duration * 0.8,
    );
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
  panner.pan.value = pan;
  oscillator
    .connect(gain)
    .connect(panner)
    .connect(isDry ? mixer.output : mixer.backing);
  oscillator.start(now);
  oscillator.stop(now + duration + 0.05);
}

interface Sweep {
  readonly volume: number;
  readonly duration: number;
  /** How narrow the band of noise is. */
  readonly focus?: number;
  /** The share of the time it takes to get loud. */
  readonly attack?: number;
}

/** Noise that rises or falls: air, a hit, something passing by. */
export function sweep(
  from: number,
  to: number,
  { volume, duration, focus = 0.8, attack = 0.3 }: Sweep,
) {
  const mixer = runningMixer();
  if (!mixer) return;
  const { context } = mixer;
  const now = context.currentTime;
  const source = context.createBufferSource();
  const band = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = mixer.noise;
  source.loop = true;
  band.type = 'bandpass';
  band.Q.value = focus;
  band.frequency.setValueAtTime(from, now);
  band.frequency.exponentialRampToValueAtTime(to, now + duration);
  gain.gain.setValueAtTime(1e-4, now);
  gain.gain.linearRampToValueAtTime(volume, now + duration * attack);
  gain.gain.exponentialRampToValueAtTime(1e-4, now + duration);
  source.connect(band).connect(gain).connect(mixer.backing);
  source.start(now, Math.random() * 2);
  source.stop(now + duration + 0.05);
}

/** Notes one after the other, or all at once without a gap. */
export function arpeggio(
  notes: readonly number[],
  gap: number,
  options: Tone,
  panOf: (index: number) => number = () => options.pan ?? 0,
) {
  notes.forEach((note, index) => {
    later(index * gap, () => {
      tone(note, { ...options, pan: panOf(index) });
    });
  });
}

const CHIME_NOTES = [69, 72, 76, 79, 84] as const;
export type Chime = 0 | 1 | 2 | 3 | 4;

/** Something fits, or is finished. Later ones ring higher. */
export function chime(step: Chime) {
  const note = CHIME_NOTES[step];
  tone(note, { volume: 0.13, duration: 1.2, wave: 'triangle' });
  tone(note + 7, { volume: 0.08, duration: 1.4 });
  tone(note + 12, { volume: 0.05, duration: 1.6 });
  sweep(3200, 1200, { volume: 0.06, duration: 0.2, focus: 1.2, attack: 0.05 });
}

/** A click. A higher step clicks higher. */
export function click(step: number) {
  tone(88 + step * 2, { volume: 0.09, duration: 0.05, wave: 'square' });
  sweep(5200, 3000, { volume: 0.09, duration: 0.04, focus: 2, attack: 0.05 });
}
