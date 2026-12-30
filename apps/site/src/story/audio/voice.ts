import { GREETING_VOICE, LINES } from '../timeline/script.ts';
import { mix } from '../interpolation.ts';
import { duckBacking, openMixer, runningMixer, soundIsMuted } from './mixer.ts';

/** The recordings in the order they are heard. */
const RECORDINGS = [GREETING_VOICE, ...LINES.map(({ voice }) => voice)];
/** Playing can begin with this many, if the rest take longer than a fair wait. */
const FIRST_NEEDED = 3;
const LONGEST_WAIT = 3000;

/** A line that began less than this long ago is said whole, in seconds. */
const BARELY_BEGUN = 0.3;
/** With less than this left of a line, it says nothing. */
const LEAST_WORTH_SAYING = 0.7;
/** To come in between two words it looks this far ahead, for a gap this long. */
const SEARCH_STEP = 0.015;
const SEARCH_STEPS = 40;
const PAUSE_LENGTH = 0.03;

const files = new Map<number, Promise<ArrayBuffer>>();
const voices = new Map<number, AudioBuffer>();
let analyser: AnalyserNode | undefined;
let speaking: AudioBufferSourceNode | undefined;
let samples = new Float32Array(512);
let loading: Promise<void> | undefined;

async function download(recording: number) {
  const response = await fetch(`/voice/say${String(recording)}.mp3`);
  if (!response.ok)
    throw new Error(`Voice ${String(recording)}: ${String(response.status)}`);
  return response.arrayBuffer();
}

function fetchVoice(recording: number) {
  const file = files.get(recording) ?? download(recording);
  files.set(recording, file);
  return file;
}

/** Fetches the voice once someone reaches for the play button, never before. */
export function prefetchVoices() {
  for (const recording of RECORDINGS)
    fetchVoice(recording).catch(() => {
      // Playing will ask for it again.
      files.delete(recording);
    });
}

async function decode(recording: number) {
  const { context } = openMixer();
  const file = await fetchVoice(recording);
  voices.set(recording, await context.decodeAudioData(file.slice(0)));
}

async function decodeEnough() {
  const all = RECORDINGS.map(decode);
  const done = Promise.allSettled(all);
  await Promise.allSettled(all.slice(0, FIRST_NEEDED));
  await Promise.race([
    done,
    new Promise((resolve) => {
      setTimeout(resolve, LONGEST_WAIT);
    }),
  ]);
}

/** Settles when there is enough of the voice to begin. */
export function loadVoices() {
  loading ??= decodeEnough();
  return loading;
}

function openAnalyser() {
  if (analyser) return analyser;
  const { context, output } = openMixer();
  analyser = context.createAnalyser();
  analyser.fftSize = 512;
  samples = new Float32Array(analyser.fftSize);
  analyser.connect(output);
  return analyser;
}

export const isSpeaking = () => speaking !== undefined;

/** The quietest moment soon after `offset`: it comes in there, not inside a word. */
function nextPause(recorded: AudioBuffer, offset: number) {
  const recording = recorded.getChannelData(0);
  const pauses = Array.from({ length: SEARCH_STEPS }, (_, step) => {
    const at = offset + step * SEARCH_STEP;
    const first = Math.round(at * recorded.sampleRate);
    const last = first + Math.round(PAUSE_LENGTH * recorded.sampleRate);
    const loudness = recording
      .subarray(first, last)
      .reduce((sum, sample) => sum + sample * sample, 0);
    return { at, loudness };
  });
  return pauses.reduce((best, pause) =>
    pause.loudness < best.loudness ? pause : best,
  ).at;
}

/** Says a recording, or the rest of it from `offset` seconds in. */
export function speak(recording: number, onEnded: () => void, offset = 0) {
  stopVoice();
  const mixer = runningMixer();
  const recorded = voices.get(recording);
  if (!mixer || !recorded) return;
  const left = recorded.duration - offset;
  if (left < LEAST_WORTH_SAYING) return;
  const start = offset < BARELY_BEGUN ? 0 : nextPause(recorded, offset);
  const source = mixer.context.createBufferSource();
  source.buffer = recorded;
  source.connect(openAnalyser());
  source.start(
    mixer.context.currentTime + Math.max(0, start - offset),
    start,
  );
  source.onended = () => {
    if (speaking !== source) return;
    speaking = undefined;
    onEnded();
  };
  speaking = source;
  duckBacking(mixer, left);
}

export function stopVoice() {
  const source = speaking;
  speaking = undefined;
  source?.stop();
}

/** How loud the voice is, from 0 to 1, smoothed so that the orb can move with it. */
export const voice = { level: 0 };

export function followVoice(duration: number) {
  const heard = isSpeaking() && !soundIsMuted() ? measureVoice() : 0;
  voice.level = mix(voice.level, heard, 1 - Math.exp(-duration * 18));
}

function measureVoice() {
  if (!analyser) return 0;
  analyser.getFloatTimeDomainData(samples);
  const power = samples.reduce((sum, sample) => sum + sample * sample, 0);
  return Math.min(1, Math.sqrt(power / samples.length) * 4.5);
}
