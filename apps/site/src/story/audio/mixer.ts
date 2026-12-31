/**
 * Everything but the voice is played live, so it can stop dead when time does.
 * The browser allows sound only after a click, so nothing is made before that.
 */
interface Mixer {
  readonly context: AudioContext;
  /** What reaches the speakers. */
  readonly output: GainNode;
  /** The music and the effects go through here, and get quieter while it speaks. */
  readonly backing: BiquadFilterNode;
  readonly ducking: GainNode;
  readonly noise: AudioBuffer;
}

const BACKING_VOLUME = 0.9;
const BACKING_UNDER_VOICE = 0.5;
const NOISE_SAMPLES = 144_000;

let mixer: Mixer | undefined;
let isMuted = true;

function createNoise(context: AudioContext) {
  const noise = context.createBuffer(2, NOISE_SAMPLES, context.sampleRate);
  for (const channel of [0, 1])
    noise.copyToChannel(
      Float32Array.from({ length: NOISE_SAMPLES }, () => Math.random() * 2 - 1),
      channel,
    );
  return noise;
}

function createMixer(): Mixer {
  const context = new AudioContext();
  const output = context.createGain();
  output.gain.value = isMuted ? 0 : 1;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -9;
  compressor.ratio.value = 5;
  output.connect(compressor).connect(context.destination);
  const backing = context.createBiquadFilter();
  backing.type = 'lowpass';
  backing.frequency.value = 16_000;
  const ducking = context.createGain();
  ducking.gain.value = BACKING_VOLUME;
  backing.connect(ducking).connect(output);
  return { context, output, backing, ducking, noise: createNoise(context) };
}

/** The mixer, once a visitor has asked for sound. */
export function openMixer() {
  mixer ??= createMixer();
  return mixer;
}

/** The mixer while it can be heard: not before the click, and not on a hidden page. */
export const runningMixer = () =>
  mixer?.context.state === 'running' ? mixer : undefined;

export const soundIsMuted = () => isMuted;

/**
 * An iPhone on silent mutes a page's live sound unless the page says it plays
 * media. Turned off, it lets the visitor's own music be.
 */
function claimSpeakers(isPlaying: boolean) {
  if (navigator.audioSession)
    navigator.audioSession.type = isPlaying ? 'playback' : 'auto';
}

export function setMuted(muted: boolean) {
  isMuted = muted;
  claimSpeakers(!muted);
  mixer?.output.gain.setTargetAtTime(
    muted ? 0 : 1,
    mixer.context.currentTime,
    0.03,
  );
}

export async function resumeSound() {
  try {
    await mixer?.context.resume();
  } catch {
    // The browser refused sound; the story goes on without it.
  }
}

export async function suspendSound() {
  await mixer?.context.suspend();
}

/** Makes room for a voice that lasts this long. */
export function duckBacking({ context, ducking }: Mixer, duration: number) {
  const now = context.currentTime;
  ducking.gain.cancelScheduledValues(now);
  ducking.gain.setTargetAtTime(BACKING_UNDER_VOICE, now, 0.06);
  ducking.gain.setTargetAtTime(BACKING_VOLUME, now + duration, 0.25);
}
