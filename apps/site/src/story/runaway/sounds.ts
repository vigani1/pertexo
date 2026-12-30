import { cue, cues, every, type SoundCue } from '../audio/cue.ts';
import { arpeggio, click, later, sweep, tone } from '../audio/instruments.ts';
import { RUNAWAY, TOY_FIRED } from './moments.ts';

export const RUNAWAY_CUES: readonly SoundCue[] = [
  cue(RUNAWAY.peeks, () => {
    tone(62, { volume: 0.12, duration: 0.16, wave: 'triangle', slide: 12 });
  }),
  ...cues(every(RUNAWAY.tiptoes + 0.06, 0.13, 3), (step) => {
    tone(76 + step * 2, {
      volume: 0.1,
      duration: 0.09,
      wave: 'triangle',
      slide: -3,
      pan: -0.3,
    });
  }),
  cue(RUNAWAY.looksBack + 0.02, () => {
    tone(83, { volume: 0.05, duration: 0.1, slide: 3 });
  }),
  cue(RUNAWAY.looksBack + 0.16, () => {
    tone(80, { volume: 0.05, duration: 0.1, slide: -3 });
  }),
  cue(RUNAWAY.revsUp, () => {
    sweep(500, 2600, { volume: 0.1, duration: 0.3, focus: 2, attack: 0.8 });
  }),
  // its shoes, further to the left with every step
  ...cues(every(RUNAWAY.revsUp + 0.04, 0.078, 21), (step) => {
    tone(step % 2 === 0 ? 60 : 64, {
      volume: 0.07,
      duration: 0.05,
      wave: 'triangle',
      slide: -5,
      pan: -0.2 - 0.02 * step,
    });
    sweep(2400, 1400, { volume: 0.05, duration: 0.03, focus: 2, attack: 0.05 });
  }),
  cue(RUNAWAY.drawn, () => {
    tone(48, { volume: 0.16, duration: 0.26, wave: 'triangle', slide: 22 });
    sweep(600, 2600, { volume: 0.1, duration: 0.24, focus: 2, attack: 0.6 });
    later(0.26, () => {
      click(3);
    });
  }),
  cue(TOY_FIRED, () => {
    tone(98, {
      volume: 0.17,
      duration: 0.26,
      wave: 'sawtooth',
      slide: -34,
      isDry: true,
    });
    tone(91, { volume: 0.12, duration: 0.3, slide: -30, isDry: true });
    tone(41, { volume: 0.3, duration: 0.22, slide: -12, isDry: true });
    sweep(6000, 900, {
      volume: 0.16,
      duration: 0.12,
      focus: 0.9,
      attack: 0.02,
    });
  }),
  cue(RUNAWAY.frozen, () => {
    arpeggio([96, 103, 100, 108], 0.035, {
      volume: 0.055,
      duration: 0.4,
      wave: 'triangle',
      pan: -0.5,
      isDry: true,
    });
    sweep(7000, 3200, { volume: 0.2, duration: 0.3, focus: 3, attack: 0.03 });
  }),
  cue(RUNAWAY.stamped + 0.12, () => {
    tone(47, { volume: 0.28, duration: 0.13, slide: -12 });
    sweep(1200, 400, {
      volume: 0.12,
      duration: 0.07,
      focus: 0.9,
      attack: 0.04,
    });
  }),
  cue(RUNAWAY.holstered, () => {
    sweep(900, 3600, { volume: 0.09, duration: 0.32, focus: 2, attack: 0.6 });
  }),
  cue(RUNAWAY.holstered + 0.3, () => {
    tone(70, { volume: 0.12, duration: 0.24, wave: 'triangle', slide: -22 });
  }),
  cue(RUNAWAY.holstered + 0.54, () => {
    click(1);
  }),
  cue(RUNAWAY.refused + 0.06, () => {
    tone(64, { volume: 0.07, duration: 0.1, wave: 'triangle' });
    later(0.09, () => {
      tone(59, { volume: 0.08, duration: 0.2, wave: 'triangle' });
    });
  }),
  cue(RUNAWAY.falls, () => {
    tone(88, { volume: 0.07, duration: 0.42, slide: -26, pan: -0.4 });
  }),
];
