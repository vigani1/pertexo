import { STORY_END, clock } from '../clock.js';
import lines from '../lines.json';

// Everything except the voice is played live, so it can stop dead when time does.
/** @type {{context: AudioContext | null, output: GainNode | undefined, ready: Promise<void> | null, muted: boolean, source: AudioBufferSourceNode | null, level: number}} */
const soundState = {
  context: null,
  output: undefined,
  ready: null,
  muted: true,
  source: null,
  level: 0,
};
let duck, veil, rainGain, padGain, padFilter, ear, earData, noise;
const padOsc = [],
  voices = {};
const VOICE = '/voice/';
// The clips are fetched once someone reaches for the play button, never before.
const HISS = [0, 1].map(() =>
    Float32Array.from({ length: 144000 }, () => Math.random() * 2 - 1),
  ),
  SPOKEN = [0, ...lines.map(({ voice }) => voice)],
  clips = new Map();
function fetchVoice(n) {
  if (!clips.has(n))
    clips.set(
      n,
      fetch(`${VOICE}say${n}.mp3`).then((r) => {
        if (!r.ok) throw Error(`Voice ${n}: ${r.status}`);
        return r.arrayBuffer();
      }),
    );
  return clips.get(n);
}
const prefetchVoices = () =>
  SPOKEN.forEach((n) =>
    fetchVoice(n).catch(() => {
      clips.delete(n);
    }),
  );
// Enough to begin: the first lines are here, and the rest are too or have had a fair wait.
async function decodeVoices() {
  const all = SPOKEN.map(async (n) => {
      voices['say' + n] = await soundState.context.decodeAudioData(
        (await fetchVoice(n)).slice(0),
      );
    }),
    done = Promise.allSettled(all);
  await Promise.allSettled(all.slice(0, 3));
  await Promise.race([done, new Promise((r) => setTimeout(r, 3000))]);
}
async function wakeSound() {
  if (!soundState.context) {
    soundState.context = new window.AudioContext();
    soundState.output = soundState.context.createGain();
    soundState.output.gain.value = soundState.muted ? 0 : 1;
    const comp = soundState.context.createDynamicsCompressor();
    comp.threshold.value = -9;
    comp.ratio.value = 5;
    soundState.output.connect(comp).connect(soundState.context.destination);
    veil = soundState.context.createBiquadFilter();
    veil.type = 'lowpass';
    veil.frequency.value = 16000;
    duck = soundState.context.createGain();
    duck.gain.value = 0.9;
    veil.connect(duck).connect(soundState.output);
    noise = soundState.context.createBuffer(
      2,
      HISS[0].length,
      soundState.context.sampleRate,
    );
    HISS.forEach((d, c) => noise.copyToChannel(d, c));
    const n = soundState.context.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const hp = soundState.context.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 900;
    const lp = soundState.context.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6500;
    rainGain = soundState.context.createGain();
    rainGain.gain.value = 0;
    n.connect(hp).connect(lp).connect(rainGain).connect(veil);
    n.start();
    padFilter = soundState.context.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 420;
    padGain = soundState.context.createGain();
    padGain.gain.value = 0;
    padFilter.connect(padGain).connect(veil);
    for (let i = 0; i < 6; i++) {
      const o = soundState.context.createOscillator();
      o.type = i % 2 ? 'triangle' : 'sawtooth';
      o.detune.value = (i - 2.5) * 4;
      o.frequency.value = 110;
      const g = soundState.context.createGain();
      g.gain.value = 0.16;
      o.connect(g).connect(padFilter);
      o.start();
      padOsc.push(o);
    }
    ear = soundState.context.createAnalyser();
    ear.fftSize = 512;
    earData = new Float32Array(512);
    ear.connect(soundState.output);
    soundState.ready = decodeVoices();
  }
  try {
    await soundState.context.resume();
  } catch {
    // The browser refused sound; the story goes on without it.
  }
}
const soundIsRunning = () =>
  soundState.context && soundState.context.state === 'running';
function speak(name, onEnded, late = 0) {
  stopVoice();
  if (!soundIsRunning() || !voices[name]) return;
  soundState.source = soundState.context.createBufferSource();
  soundState.source.buffer = voices[name];
  soundState.source.connect(ear);
  soundState.source.start(0, late);
  const me = soundState.source;
  me.onended = () => {
    if (soundState.source === me) {
      soundState.source = null;
      onEnded();
    }
  };
  const t = soundState.context.currentTime,
    L = voices[name].duration - late;
  duck.gain.cancelScheduledValues(t);
  duck.gain.setTargetAtTime(0.5, t, 0.06);
  duck.gain.setTargetAtTime(0.9, t + L, 0.25);
}
function stopVoice() {
  try {
    soundState.source?.stop();
  } catch {
    // It had already ended.
  }
  soundState.source = null;
}
function chord(m) {
  if (m === mode || !soundState.context) return;
  mode = m;
  PAD_CHORDS[m].forEach((n, i) =>
    padOsc[i].frequency.setTargetAtTime(
      440 * 2 ** ((n - 69) / 12),
      soundState.context.currentTime,
      0.4,
    ),
  );
}
const afterSeconds = (s, f) => setTimeout(f, s * 1000);
function playTone(
  note,
  vol = 0.1,
  L = 0.5,
  type = 'sine',
  slide = 0,
  pan = 0,
  dry = false,
) {
  if (!soundIsRunning()) return;
  const t = soundState.context.currentTime,
    o = soundState.context.createOscillator(),
    g = soundState.context.createGain(),
    p = soundState.context.createStereoPanner(),
    f = 440 * 2 ** ((note - 69) / 12);
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide)
    o.frequency.exponentialRampToValueAtTime(
      f * 2 ** (slide / 12),
      t + L * 0.8,
    );
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(1e-4, t + L);
  p.pan.value = pan;
  o.connect(g)
    .connect(p)
    .connect(dry ? soundState.output : veil);
  o.start(t);
  o.stop(t + L + 0.05);
}
function playNoiseSweep(vol, L, from, to, q = 0.8, attack = 0.3) {
  if (!soundIsRunning()) return;
  const t = soundState.context.currentTime,
    n = soundState.context.createBufferSource(),
    b = soundState.context.createBiquadFilter(),
    g = soundState.context.createGain();
  n.buffer = noise;
  n.loop = true;
  b.type = 'bandpass';
  b.Q.value = q;
  b.frequency.setValueAtTime(from, t);
  b.frequency.exponentialRampToValueAtTime(to, t + L);
  g.gain.setValueAtTime(1e-4, t);
  g.gain.linearRampToValueAtTime(vol, t + L * attack);
  g.gain.exponentialRampToValueAtTime(1e-4, t + L);
  n.connect(b).connect(g).connect(veil);
  n.start(t, Math.random() * 2);
  n.stop(t + L + 0.05);
}
const playJoinSound = (i) => {
  const n = [69, 72, 76, 79, 84][i];
  playTone(n, 0.13, 1.2, 'triangle');
  playTone(n + 7, 0.08, 1.4, 'sine');
  playTone(n + 12, 0.05, 1.6, 'sine');
  playNoiseSweep(0.06, 0.2, 3200, 1200, 1.2, 0.05);
};
const playClickSound = (i) => {
  playTone(88 + i * 2, 0.09, 0.05, 'square');
  playNoiseSweep(0.09, 0.04, 5200, 3000, 2, 0.05);
};
const voiceLevel = () => {
  if (!ear) return 0;
  ear.getFloatTimeDomainData(earData);
  let s = 0;
  for (const v of earData) s += v * v;
  return Math.min(1, Math.sqrt(s / earData.length) * 4.5);
};
function updateScore() {
  if (!soundIsRunning()) return;
  const c = soundState.context.currentTime,
    off = clock.position >= 21.4 && clock.position < 24.4,
    ends = clock.position < 0.1 || clock.position > STORY_END - 0.05;
  rainGain.gain.value = 0;
  padGain.gain.setTargetAtTime(
    off ? 0 : ends ? 0.05 : 0.055,
    c,
    off ? 0.02 : 0.4,
  );
  padFilter.frequency.setTargetAtTime(
    off
      ? 90
      : clock.position > 17.1 && clock.position < 18.5
        ? 260
        : 420 + soundState.level * 200 + (clock.position > 45.1 ? 260 : 0),
    c,
    0.3,
  );
  chord(
    clock.position < 1
      ? 'open'
      : clock.position < 12.9
        ? 'build'
        : clock.position < 17.1
          ? 'run'
          : clock.position < 19.3
            ? 'trouble'
            : clock.position < 26.7
              ? 'run'
              : clock.position < 30.2
                ? 'wait'
                : clock.position < 50.2
                  ? 'done'
                  : clock.position < 52.8
                    ? 'trouble'
                    : 'open',
  );
  // a light pulse that keeps time with the story, and stops dead when the power does
  const b = Math.floor(clock.position * 4);
  if (
    beat !== null &&
    b > beat &&
    b - beat < 4 &&
    !off &&
    clock.position > 1 &&
    clock.position < 52.8 &&
    !(clock.position > 27 && clock.position < 29.9)
  ) {
    const n = PAD_CHORDS[mode];
    playTone(
      n[[3, 5, 4, 5, 2, 5, 4, 3][b % 8]] + 12,
      b % 4 ? 0.018 : 0.032,
      0.22,
      'triangle',
      0,
      b % 2 ? 0.4 : -0.4,
    );
    if (b % 4 === 0) playTone(33, 0.1, 0.16, 'sine', -10);
  }
  beat = b;
}
const PAD_CHORDS = {
  open: [36, 48, 55, 62, 67, 71],
  build: [45, 52, 57, 60, 64, 71],
  run: [41, 53, 57, 60, 64, 72],
  trouble: [38, 45, 53, 57, 60, 64],
  wait: [43, 50, 55, 59, 62, 69],
  done: [36, 48, 55, 64, 67, 74],
};
let mode = '',
  beat = null;

export {
  afterSeconds,
  playClickSound,
  playJoinSound,
  playNoiseSweep,
  playTone,
  prefetchVoices,
  soundIsRunning,
  soundState,
  speak,
  stopVoice,
  updateScore,
  voiceLevel,
  wakeSound,
};
