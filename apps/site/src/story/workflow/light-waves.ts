import type { Point } from '../geometry.ts';
import { AT } from '../timeline/moments.ts';
import { PACK_TOP, PUBLISH_BUTTON } from './placements.ts';
import { CARD_WIDTH, type Step, steps } from './workflow.ts';

/** A ring of light that runs out over the board. */
interface LightWave {
  readonly time: number;
  readonly from: Point;
  readonly duration: number;
  readonly reach: number;
  readonly strength: number;
}

/** The first one brings the steps up. */
const FIRST_WAVE: LightWave = {
  time: AT.lightsUp,
  from: [112, 30],
  duration: 1.35,
  reach: 2100,
  strength: 1,
};

export const LIGHT_WAVES: readonly LightWave[] = [
  FIRST_WAVE,
  {
    time: AT.draftPlaced,
    from: [1832, 30],
    duration: 1.2,
    reach: 1100,
    strength: 0.8,
  },
  {
    time: AT.publishPressed + 0.03,
    from: [PUBLISH_BUTTON[0], 40],
    duration: 1.3,
    reach: 1900,
    strength: 0.6,
  },
  {
    time: AT.placeFound,
    from: [640, 30],
    duration: 1.3,
    reach: 1700,
    strength: 0.9,
  },
  {
    time: AT.split,
    from: [PACK_TOP[0], -20],
    duration: 1.1,
    reach: 1000,
    strength: 0.8,
  },
];

/** When a card comes up: as the first wave reaches it, or once the assistant adds it. */
export const revealTime = (step: Step) =>
  step === steps.update
    ? AT.draftPlaced
    : FIRST_WAVE.time +
      (Math.hypot(step.x + CARD_WIDTH / 2 - FIRST_WAVE.from[0], step.y) /
        FIRST_WAVE.reach) *
        FIRST_WAVE.duration;
