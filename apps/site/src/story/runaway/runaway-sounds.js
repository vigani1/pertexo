import {
  afterSeconds,
  playClickSound,
  playNoiseSweep,
  playTone,
} from '../audio/sound.js';
import {
  DRAW,
  FALL,
  FIRE_TOY,
  FREEZE_MESSAGE,
  HOLSTER,
  LOOK,
  PEEK,
  REFUSED,
  REV,
  STAMP,
  TIPTOE,
} from './runaway-timing.js';

const RUNAWAY_SOUND_CUES = [
  { time: PEEK, play: () => playTone(62, 0.12, 0.16, 'triangle', 12) },
  ...[0, 1, 2].map((i) => ({
    time: TIPTOE + 0.06 + i * 0.13,
    play: () => playTone(76 + i * 2, 0.1, 0.09, 'triangle', -3, -0.3),
  })),
  { time: LOOK + 0.02, play: () => playTone(83, 0.05, 0.1, 'sine', 3) },
  { time: LOOK + 0.16, play: () => playTone(80, 0.05, 0.1, 'sine', -3) },
  { time: REV, play: () => playNoiseSweep(0.1, 0.3, 500, 2600, 2, 0.8) },
  ...Array.from({ length: 21 }, (_, i) => ({
    time: REV + 0.04 + i * 0.078,
    play: () => {
      playTone(i % 2 ? 64 : 60, 0.07, 0.05, 'triangle', -5, -0.2 - 0.02 * i);
      playNoiseSweep(0.05, 0.03, 2400, 1400, 2, 0.05);
    },
  })),
  {
    time: DRAW,
    play: () => {
      playTone(48, 0.16, 0.26, 'triangle', 22);
      playNoiseSweep(0.1, 0.24, 600, 2600, 2, 0.6);
      afterSeconds(0.26, () => playClickSound(3));
    },
  },
  {
    time: FIRE_TOY,
    play: () => {
      playTone(98, 0.17, 0.26, 'sawtooth', -34, 0, true);
      playTone(91, 0.12, 0.3, 'sine', -30, 0, true);
      playTone(41, 0.3, 0.22, 'sine', -12, 0, true);
      playNoiseSweep(0.16, 0.12, 6000, 900, 0.9, 0.02);
    },
  },
  {
    time: FREEZE_MESSAGE,
    play: () => {
      [96, 103, 100, 108].forEach((n, i) =>
        afterSeconds(i * 0.035, () =>
          playTone(n, 0.055, 0.4, 'triangle', 0, -0.5, true),
        ),
      );
      playNoiseSweep(0.2, 0.3, 7000, 3200, 3, 0.03);
    },
  },
  {
    time: STAMP + 0.12,
    play: () => {
      playTone(47, 0.28, 0.13, 'sine', -12);
      playNoiseSweep(0.12, 0.07, 1200, 400, 0.9, 0.04);
    },
  },
  { time: HOLSTER, play: () => playNoiseSweep(0.09, 0.32, 900, 3600, 2, 0.6) },
  {
    time: HOLSTER + 0.3,
    play: () => playTone(70, 0.12, 0.24, 'triangle', -22),
  },
  { time: HOLSTER + 0.54, play: () => playClickSound(1) },
  {
    time: REFUSED + 0.06,
    play: () => {
      playTone(64, 0.07, 0.1, 'triangle');
      afterSeconds(0.09, () => playTone(59, 0.08, 0.2, 'triangle'));
    },
  },
  { time: FALL, play: () => playTone(88, 0.07, 0.42, 'sine', -26, -0.4) },
];

export { RUNAWAY_SOUND_CUES };
