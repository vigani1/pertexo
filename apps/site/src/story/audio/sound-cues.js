import { cardRevealTime } from '../board/light-waves.js';
import {
  APPLY_DRAFT,
  MAKE_ROOM,
  PLACE_DRAFT,
  ORDER_UPDATES,
  workflowCards,
} from '../board/workflow.js';
import { SPLIT } from '../orb/orb-layout.js';
import { RUNAWAY_SOUND_CUES } from '../runaway/runaway-sounds.js';
import {
  afterSeconds,
  playClickSound,
  playJoinSound,
  playNoiseSweep,
  playTone,
  stopVoice,
} from './sound.js';

const SOUND_CUES = [
  { time: 0.35, play: () => playNoiseSweep(0.13, 1.5, 2600, 500, 0.7, 0.4) },
  {
    time: 1.05,
    play: () => {
      playTone(40, 0.3, 0.5, 'sine', -14);
      playNoiseSweep(0.16, 0.9, 500, 3200, 0.7, 0.2);
    },
  },
  ...workflowCards.map((n, i) => ({
    time: cardRevealTime(n) + 0.05,
    play: () =>
      playTone(
        [64, 67, 71, 74, 76, 79, 72, 73][i],
        0.05,
        0.5,
        'triangle',
        0,
        (i - 2.5) * 0.25,
      ),
  })),
  ...[3.2, 3.52, 3.84, 4.16, 4.46].map((s, i) => ({
    time: s,
    play: () => playClickSound(i),
  })),
  { time: 4.6, play: () => playNoiseSweep(0.07, 0.5, 900, 3000, 1, 0.5) },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
    time: 5.12 + i * 0.125,
    play: () =>
      playTone(84 + [0, 3, 1, 4, 2, 5, 1, 3][i], 0.022, 0.04, 'square'),
  })),
  { time: 6.22, play: () => playClickSound(2) },
  {
    time: MAKE_ROOM,
    play: () => {
      playTone(43, 0.26, 0.2, 'triangle', -9);
      playNoiseSweep(0.13, 0.5, 1600, 300, 0.8, 0.05);
    },
  },
  {
    time: PLACE_DRAFT,
    play: () => {
      playTone(36, 0.32, 0.3, 'sine', -10);
      playNoiseSweep(0.16, 0.2, 1200, 300, 0.8, 0.03);
    },
  },
  {
    time: APPLY_DRAFT,
    play: () => {
      playClickSound(4);
      playJoinSound(1);
    },
  },
  {
    time: 36.42,
    play: () =>
      [72, 76, 79, 83].forEach((n, i) =>
        afterSeconds(i * 0.13, () =>
          playTone(n, 0.035, 0.5, 'sine', 0, (i - 1.5) * 0.4),
        ),
      ),
  },
  {
    time: 37.5,
    play: () => {
      playClickSound(0);
      playTone(50, 0.22, 0.2, 'triangle', -8);
    },
  },
  { time: 38.3, play: () => playNoiseSweep(0.09, 0.4, 700, 3400, 1, 0.6) },
  ...Array.from({ length: 28 }, (_, i) => ({
    time: 39.12 + i * 0.146,
    play: () =>
      playTone(88 + [0, 2, 4, 1, 3, 5, 2, 4][i % 8], 0.014, 0.04, 'square'),
  })),
  ...RUNAWAY_SOUND_CUES,
  ...[21.7, 22.15, 22.6, 23.05, 23.5, 23.95].map((s, i) => ({
    time: s,
    play: () =>
      [91, 95, 98].forEach((n, j) =>
        afterSeconds(j * 0.11, () =>
          playTone(
            n - (i % 2),
            0.034 - 0.003 * i,
            0.16,
            'triangle',
            2,
            Math.sin(i * 2 + j) * 0.6,
          ),
        ),
      ),
  })),
  {
    time: 24.5,
    play: () =>
      [98, 95, 103].forEach((n, j) =>
        afterSeconds(j * 0.05, () => playTone(n, 0.05, 0.12, 'triangle', 5)),
      ),
  },
  { time: 10.3, play: () => playNoiseSweep(0.08, 0.6, 900, 3600, 1, 0.6) },
  {
    time: 11.05,
    play: () => {
      playClickSound(4);
      playJoinSound(2);
    },
  },
  { time: 12.55, play: () => playNoiseSweep(0.09, 0.6, 900, 3000, 1, 0.4) },
  ...[12.9, 13.38].map((s, i) => ({
    time: s,
    play: () => playTone(79 + i * 3, 0.05, 0.22, 'sine'),
  })),
  {
    time: 13.86,
    play: () => {
      playTone(43, 0.26, 0.2, 'triangle', -8);
      playJoinSound(0);
    },
  },
  ...ORDER_UPDATES.map(({ time }, i) => ({
    time: time + 0.06,
    play: () => {
      playClickSound(i);
      playTone(74 + i * 2, 0.06, 0.12, 'triangle');
    },
  })),
  ...[30.94, 31.34, 31.68].map((s, i) => ({
    time: s,
    play: () => playTone(74 + i * 3, 0.05, 0.2, 'sine'),
  })),
  {
    time: 32.18,
    play: () => {
      playTone(43, 0.28, 0.2, 'triangle', -8);
      playJoinSound(1);
    },
  },
  { time: 32.24, play: () => playNoiseSweep(0.1, 0.24, 500, 4200, 1, 0.9) },
  {
    time: SPLIT,
    play: () => {
      playTone(38, 0.3, 0.35, 'sine', -10);
      playNoiseSweep(0.22, 0.8, 5200, 900, 0.7, 0.02);
      for (let i = 0; i < 22; i++)
        afterSeconds(i * 0.022 + 0.02, () =>
          playTone(
            76 + [0, 3, 5, 7, 10, 12, 15][(i * 5) % 7] + (i % 3) * 5,
            0.026,
            0.16,
            'triangle',
            2,
            Math.sin(i * 2.4) * 0.8,
          ),
        );
    },
  },
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => ({
    time: 33.42 + i * 0.095,
    play: () =>
      playTone(
        88 + [0, 4, 7, 2, 9, 5][i % 6],
        0.024,
        0.09,
        'triangle',
        3,
        Math.sin(i * 1.9) * 0.6,
      ),
  })),
  {
    time: 34.78,
    play: () => {
      playTone(45, 0.26, 0.3, 'sine', 7);
      playNoiseSweep(0.12, 0.25, 900, 4200, 1, 0.8);
      playJoinSound(2);
    },
  },
  { time: 27.9, play: () => playNoiseSweep(0.05, 0.8, 300, 700, 0.8, 0.6) },
  { time: 28.9, play: () => playNoiseSweep(0.05, 0.8, 300, 700, 0.8, 0.6) },
  ...[28.3, 28.85, 29.4].map((s, i) => ({
    time: s,
    play: () => playTone(67 + i * 2, 0.03, 0.7, 'sine'),
  })),
  {
    time: 29.95,
    play: () => {
      playTone(76, 0.07, 0.2, 'triangle', 4);
      playTone(83, 0.05, 0.35, 'sine');
    },
  },
  ...workflowCards.map(({ finishTime }, i) => ({
    time: finishTime,
    play: () => playJoinSound(i > 5 ? 3 : i),
  })),
  { time: 14.95, play: () => playNoiseSweep(0.1, 0.4, 700, 3800, 1, 0.5) },
  {
    time: 17.15,
    play: () => {
      playTone(52, 0.2, 0.3, 'sawtooth', -9);
      playNoiseSweep(0.18, 0.16, 2600, 500, 0.9, 0.02);
    },
  },
  {
    time: 18.5,
    play: () => {
      playTone(76, 0.08, 0.15, 'triangle');
      afterSeconds(0.09, () => playTone(81, 0.08, 0.3, 'triangle'));
    },
  },
  {
    time: 21.44,
    play: () => {
      stopVoice();
      playTone(45, 0.36, 0.55, 'sine', -26);
      playNoiseSweep(0.34, 0.14, 5200, 300, 0.8, 0.02);
    },
  },
  {
    time: 21.4,
    play: () => {
      playTone(50, 0.34, 0.22, 'triangle', -16);
      playNoiseSweep(0.2, 0.1, 1800, 300, 0.8, 0.02);
    },
  },
  { time: 21.86, play: () => playTone(38, 0.2, 0.16, 'sine', -6) },
  { time: 22.34, play: () => playTone(38, 0.12, 0.14, 'sine', -6) },
  { time: 22.62, play: () => playTone(38, 0.07, 0.12, 'sine', -6) },
  { time: 24.92, play: () => playJoinSound(0) },
  { time: 25.36, play: () => playJoinSound(1) },
  { time: 25.82, play: () => playJoinSound(3) },
  {
    time: 24.42,
    play: () => {
      playTone(33, 0.22, 1, 'sawtooth', 12);
      playNoiseSweep(0.12, 1.1, 160, 3000, 0.7, 0.8);
    },
  },
  {
    time: 26.75,
    play: () => {
      playTone(72, 0.07, 0.9, 'sine');
      afterSeconds(0.18, () => playTone(67, 0.07, 1.1, 'sine'));
    },
  },
  { time: 29.85, play: () => playClickSound(3) },
  {
    time: 45.7,
    play: () =>
      [60, 64, 67, 71, 76].forEach((n, i) =>
        afterSeconds(i * 0.09, () =>
          playTone(n, 0.06, 0.8, 'triangle', 0, (i - 2) * 0.3),
        ),
      ),
  },
  { time: 48.6, play: () => playNoiseSweep(0.1, 1, 400, 2400, 0.8, 0.6) },
  {
    time: 50.35,
    play: () => {
      playTone(74, 0.06, 1.8, 'sine', -1, -0.4);
      playTone(75, 0.06, 1.8, 'sine', 1, 0.4);
    },
  },
  { time: 52.9, play: () => playNoiseSweep(0.13, 1.8, 300, 2400, 0.7, 0.6) },
];

export { SOUND_CUES };
