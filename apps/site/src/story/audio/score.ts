import {
  type Changes,
  clock,
  isBetween,
  latestChange,
} from '../timeline/clock.ts';
import { AT, STORY_END } from '../timeline/moments.ts';
import { frequencyOf, tone } from './instruments.ts';
import { openMixer, runningMixer } from './mixer.ts';
import { voice } from './voice.ts';

type Chord = readonly [number, number, number, number, number, number];

const CHORDS = {
  open: [36, 48, 55, 62, 67, 71],
  build: [45, 52, 57, 60, 64, 71],
  run: [41, 53, 57, 60, 64, 72],
  trouble: [38, 45, 53, 57, 60, 64],
  wait: [43, 50, 55, 59, 62, 69],
  done: [36, 48, 55, 64, 67, 74],
} satisfies Record<string, Chord>;

const CHORD_CHANGES: Changes<{ readonly chord: Chord }> = [
  { at: 0, chord: CHORDS.open },
  { at: 1, chord: CHORDS.build },
  { at: 12.9, chord: CHORDS.run },
  { at: 17.1, chord: CHORDS.trouble },
  { at: 19.3, chord: CHORDS.run },
  { at: 26.7, chord: CHORDS.wait },
  { at: 30.2, chord: CHORDS.done },
  { at: 50.2, chord: CHORDS.trouble },
  { at: AT.ending, chord: CHORDS.open },
];

const BEATS_PER_SECOND = 4;
/** Which note of the chord each of eight beats plays. */
const MELODY = [3, 5, 4, 5, 2, 5, 4, 3] as const;
const BASS_NOTE = 33;

/** The soft chord that lies under everything. */
interface Pad {
  readonly gain: GainNode;
  readonly filter: BiquadFilterNode;
  readonly oscillators: readonly OscillatorNode[];
}

let pad: Pad | undefined;
let playing: Chord | undefined;
let lastBeat: number | undefined;

export function startPad() {
  if (pad) return;
  const { context, backing } = openMixer();
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = context.createGain();
  gain.gain.value = 0;
  filter.connect(gain).connect(backing);
  const oscillators = CHORDS.open.map((_, index) => {
    const oscillator = context.createOscillator();
    oscillator.type = index % 2 === 0 ? 'sawtooth' : 'triangle';
    oscillator.detune.value = (index - 2.5) * 4;
    oscillator.frequency.value = 110;
    const share = context.createGain();
    share.gain.value = 0.16;
    oscillator.connect(share).connect(filter);
    oscillator.start();
    return oscillator;
  });
  pad = { gain, filter, oscillators };
}

function padBrightness() {
  if (isBetween(17.1, AT.retryStarted)) return 260;
  const afterwards = clock.position > AT.runOpened ? 260 : 0;
  return 420 + voice.level * 200 + afterwards;
}

function playPad(
  { gain, filter, oscillators }: Pad,
  now: number,
  chord: Chord,
  isDark: boolean,
) {
  const isResting = clock.position < 0.1 || clock.position > STORY_END - 0.05;
  gain.gain.setTargetAtTime(
    isDark ? 0 : isResting ? 0.05 : 0.055,
    now,
    isDark ? 0.02 : 0.4,
  );
  filter.frequency.setTargetAtTime(isDark ? 90 : padBrightness(), now, 0.3);
  if (chord === playing) return;
  playing = chord;
  oscillators.forEach((oscillator, index) => {
    const note = chord[index];
    if (note !== undefined)
      oscillator.frequency.setTargetAtTime(frequencyOf(note), now, 0.4);
  });
}

/** A light pulse that keeps time with the story, except while it sleeps. */
function playBeat(chord: Chord, isDark: boolean) {
  const beat = Math.floor(clock.position * BEATS_PER_SECOND);
  const passed = lastBeat === undefined ? 0 : beat - lastBeat;
  lastBeat = beat;
  if (passed <= 0 || passed >= 4 || isDark) return;
  if (!isBetween(1, AT.ending) || isBetween(27, 29.9)) return;
  const isAccent = beat % 4 === 0;
  const note = chord[MELODY[beat % MELODY.length] ?? 0];
  tone(note + 12, {
    volume: isAccent ? 0.032 : 0.018,
    duration: 0.22,
    wave: 'triangle',
    pan: beat % 2 === 0 ? -0.4 : 0.4,
  });
  if (isAccent) tone(BASS_NOTE, { volume: 0.1, duration: 0.16, slide: -10 });
}

/** Keeps the music with the story. It stops dead when the power does. */
export function updateScore() {
  const mixer = runningMixer();
  if (!mixer || !pad) return;
  const isDark = clock.position >= AT.crashed && clock.position < AT.powerBack;
  const { chord } = latestChange(CHORD_CHANGES).now;
  playPad(pad, mixer.context.currentTime, chord, isDark);
  playBeat(chord, isDark);
}
