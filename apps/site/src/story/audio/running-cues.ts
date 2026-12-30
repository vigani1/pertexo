import { AT } from '../timeline/moments.ts';
import { type Step, steps } from '../workflow/workflow.ts';
import { around, cue, cues, every, type SoundCue } from './cue.ts';
import {
  arpeggio,
  type Chime,
  chime,
  click,
  later,
  sweep,
  tone,
} from './instruments.ts';
import { stopVoice } from './voice.ts';

const finished = ({ runs }: Step & Required<Pick<Step, 'runs'>>, step: Chime) =>
  cue(runs[1], () => {
    chime(step);
  });

const thud = (time: number, volume: number, duration: number) =>
  cue(time, () => {
    tone(38, { volume, duration, slide: -6 });
  });

const FINISHES = [
  finished(steps.order, 0),
  finished(steps.stock, 1),
  finished(steps.approval, 2),
  finished(steps.pack, 3),
  finished(steps.shipment, 3),
  finished(steps.update, 3),
  finished(steps.email, 4),
];

/** A step that doesn't answer, and the second try. */
const RETRY: readonly SoundCue[] = [
  cue(AT.firstTryFailed, () => {
    tone(52, { volume: 0.2, duration: 0.3, wave: 'sawtooth', slide: -9 });
    sweep(2600, 500, {
      volume: 0.18,
      duration: 0.16,
      focus: 0.9,
      attack: 0.02,
    });
  }),
  cue(AT.retryStarted, () => {
    tone(76, { volume: 0.08, duration: 0.15, wave: 'triangle' });
    later(0.09, () => {
      tone(81, { volume: 0.08, duration: 0.3, wave: 'triangle' });
    });
  }),
];

/** The bump, the dark, the stars, and the way back. */
const OUTAGE: readonly SoundCue[] = [
  cue(AT.crashed, () => {
    tone(50, { volume: 0.34, duration: 0.22, wave: 'triangle', slide: -16 });
    sweep(1800, 300, { volume: 0.2, duration: 0.1, attack: 0.02 });
  }),
  cue(AT.powerLost, () => {
    stopVoice();
    tone(45, { volume: 0.36, duration: 0.55, slide: -26 });
    sweep(5200, 300, { volume: 0.34, duration: 0.14, attack: 0.02 });
  }),
  thud(AT.fell, 0.2, 0.16),
  thud(AT.bounced, 0.12, 0.14),
  thud(AT.settled, 0.07, 0.12),
  ...cues(every(21.7, 0.45, 6), (round) => {
    arpeggio(
      [91, 95, 98].map((note) => note - (round % 2)),
      0.11,
      {
        volume: 0.034 - 0.003 * round,
        duration: 0.16,
        wave: 'triangle',
        slide: 2,
      },
      (star) => Math.sin(round * 2 + star) * 0.6,
    );
  }),
  cue(AT.torchLit, () => {
    tone(33, { volume: 0.22, duration: 1, wave: 'sawtooth', slide: 12 });
    sweep(160, 3000, { volume: 0.12, duration: 1.1, focus: 0.7, attack: 0.8 });
  }),
  cue(24.5, () => {
    arpeggio([98, 95, 103], 0.05, {
      volume: 0.05,
      duration: 0.12,
      wave: 'triangle',
      slide: 5,
    });
  }),
  cue(24.92, () => {
    chime(0);
  }),
  cue(25.36, () => {
    chime(1);
  }),
  cue(25.82, () => {
    chime(3);
  }),
];

/** Four days asleep, then a yes. */
const APPROVAL: readonly SoundCue[] = [
  cue(26.75, () => {
    tone(72, { volume: 0.07, duration: 0.9 });
    later(0.18, () => {
      tone(67, { volume: 0.07, duration: 1.1 });
    });
  }),
  ...cues([27.9, 28.9], () => {
    sweep(300, 700, { volume: 0.05, duration: 0.8, attack: 0.6 });
  }),
  ...cues([28.3, 28.85, 29.4], (index) => {
    tone(67 + index * 2, { volume: 0.03, duration: 0.7 });
  }),
  cue(29.85, () => {
    click(3);
  }),
  cue(AT.approved, () => {
    tone(76, { volume: 0.07, duration: 0.2, wave: 'triangle', slide: 4 });
    tone(83, { volume: 0.05, duration: 0.35 });
  }),
];

/** One becomes two hundred, and one again. */
const FOR_EACH: readonly SoundCue[] = [
  ...cues([30.94, 31.34, 31.68], (index) => {
    tone(74 + index * 3, { volume: 0.05, duration: 0.2 });
  }),
  cue(AT.forEachPlaced, () => {
    tone(43, { volume: 0.28, duration: 0.2, wave: 'triangle', slide: -8 });
    chime(1);
  }),
  cue(32.24, () => {
    sweep(500, 4200, { volume: 0.1, duration: 0.24, focus: 1, attack: 0.9 });
  }),
  cue(AT.split, () => {
    tone(38, { volume: 0.3, duration: 0.35, slide: -10 });
    sweep(5200, 900, { volume: 0.22, duration: 0.8, focus: 0.7, attack: 0.02 });
    every(0.02, 0.022, 22).forEach((delay, index) => {
      later(delay, () => {
        const note = around([0, 3, 5, 7, 10, 12, 15], index * 5);
        tone(76 + note + (index % 3) * 5, {
          volume: 0.026,
          duration: 0.16,
          wave: 'triangle',
          slide: 2,
          pan: Math.sin(index * 2.4) * 0.8,
        });
      });
    });
  }),
  ...cues(every(33.42, 0.095, 12), (index) => {
    tone(88 + around([0, 4, 7, 2, 9, 5], index), {
      volume: 0.024,
      duration: 0.09,
      wave: 'triangle',
      slide: 3,
      pan: Math.sin(index * 1.9) * 0.6,
    });
  }),
  cue(34.78, () => {
    tone(45, { volume: 0.26, duration: 0.3, slide: 7 });
    sweep(900, 4200, { volume: 0.12, duration: 0.25, focus: 1, attack: 0.8 });
    chime(2);
  }),
];

/** It thinks, calls a tool, and types. */
const AGENT: readonly SoundCue[] = [
  cue(36.42, () => {
    arpeggio(
      [72, 76, 79, 83],
      0.13,
      { volume: 0.035, duration: 0.5 },
      (index) => (index - 1.5) * 0.4,
    );
  }),
  cue(AT.toolCalled, () => {
    click(0);
    tone(50, { volume: 0.22, duration: 0.2, wave: 'triangle', slide: -8 });
  }),
  cue(38.3, () => {
    sweep(700, 3400, { volume: 0.09, duration: 0.4, focus: 1, attack: 0.6 });
  }),
  ...cues(every(39.12, 0.146, 28), (index) => {
    tone(88 + around([0, 2, 4, 1, 3, 5, 2, 4], index), {
      volume: 0.014,
      duration: 0.04,
      wave: 'square',
    });
  }),
];

/** The finished run, every run, and the call it isn't sure about. */
const RUNS: readonly SoundCue[] = [
  cue(45.7, () => {
    arpeggio(
      [60, 64, 67, 71, 76],
      0.09,
      { volume: 0.06, duration: 0.8, wave: 'triangle' },
      (index) => (index - 2) * 0.3,
    );
  }),
  cue(48.6, () => {
    sweep(400, 2400, { volume: 0.1, duration: 1, attack: 0.6 });
  }),
  cue(50.35, () => {
    tone(74, { volume: 0.06, duration: 1.8, slide: -1, pan: -0.4 });
    tone(75, { volume: 0.06, duration: 1.8, slide: 1, pan: 0.4 });
  }),
  cue(52.9, () => {
    sweep(300, 2400, { volume: 0.13, duration: 1.8, focus: 0.7, attack: 0.6 });
  }),
];

export const RUNNING_CUES = [
  ...FINISHES,
  ...RETRY,
  ...OUTAGE,
  ...APPROVAL,
  ...FOR_EACH,
  ...AGENT,
  ...RUNS,
];
