import { AT } from '../timeline/moments.ts';
import {
  DRAWN_BY_ORB,
  ORDER_UPDATES,
  STEP_NAMES,
  type StepName,
  steps,
} from '../workflow/workflow.ts';
import { revealTime } from '../workflow/light-waves.ts';
import { around, cue, cues, every, type SoundCue } from './cue.ts';
import { chime, click, sweep, tone } from './instruments.ts';

/** Each step rings its own note as it comes up. */
const STEP_NOTES: Record<StepName, number> = {
  order: 64,
  stock: 67,
  approval: 71,
  shipment: 74,
  email: 76,
  stop: 79,
  update: 72,
  pack: 73,
};

/** From the cover to a published workflow with an order on its way in. */
export const BUILDING_CUES: readonly SoundCue[] = [
  cue(0.35, () => {
    sweep(2600, 500, { volume: 0.13, duration: 1.5, focus: 0.7, attack: 0.4 });
  }),
  cue(AT.lightsUp, () => {
    tone(40, { volume: 0.3, duration: 0.5, slide: -14 });
    sweep(500, 3200, { volume: 0.16, duration: 0.9, focus: 0.7, attack: 0.2 });
  }),
  ...cues(
    STEP_NAMES.map((name) => revealTime(steps[name]) + 0.05),
    (index) => {
      const name = STEP_NAMES[index] ?? 'order';
      tone(STEP_NOTES[name], {
        volume: 0.05,
        duration: 0.5,
        wave: 'triangle',
        pan: (index - 2.5) * 0.25,
      });
    },
  ),
  ...cues(
    DRAWN_BY_ORB.map(({ drawn }) => drawn[1]),
    click,
  ),

  // the assistant: a request typed and sent, a step added, the draft applied
  cue(4.6, () => {
    sweep(900, 3000, { volume: 0.07, duration: 0.5, focus: 1, attack: 0.5 });
  }),
  ...cues(every(5.12, 0.125, 8), (index) => {
    tone(84 + around([0, 3, 1, 4, 2, 5, 1, 3], index), {
      volume: 0.022,
      duration: 0.04,
      wave: 'square',
    });
  }),
  cue(AT.requestSent, () => {
    click(2);
  }),
  cue(AT.roomMade, () => {
    tone(43, { volume: 0.26, duration: 0.2, wave: 'triangle', slide: -9 });
    sweep(1600, 300, { volume: 0.13, duration: 0.5, attack: 0.05 });
  }),
  cue(AT.draftPlaced, () => {
    tone(36, { volume: 0.32, duration: 0.3, slide: -10 });
    sweep(1200, 300, { volume: 0.16, duration: 0.2, attack: 0.03 });
  }),
  cue(AT.draftApplied, () => {
    click(4);
    chime(1);
  }),

  cue(10.3, () => {
    sweep(900, 3600, { volume: 0.08, duration: 0.6, focus: 1, attack: 0.6 });
  }),
  cue(AT.publishPressed, () => {
    click(4);
    chime(2);
  }),

  // it looks through the triggers and takes one
  cue(12.55, () => {
    sweep(900, 3000, { volume: 0.09, duration: 0.6, focus: 1, attack: 0.4 });
  }),
  ...cues([12.9, 13.38], (index) => {
    tone(79 + index * 3, { volume: 0.05, duration: 0.22 });
  }),
  cue(AT.triggerPlaced, () => {
    tone(43, { volume: 0.26, duration: 0.2, wave: 'triangle', slide: -8 });
    chime(0);
  }),
  ...cues(
    ORDER_UPDATES.map(({ time }) => time + 0.06),
    (index) => {
      click(index);
      tone(74 + index * 2, { volume: 0.06, duration: 0.12, wave: 'triangle' });
    },
  ),
  cue(AT.orderSettled, () => {
    sweep(700, 3800, { volume: 0.1, duration: 0.4, focus: 1, attack: 0.5 });
  }),
];
