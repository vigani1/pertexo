import { projectPoint } from '../camera/view.ts';
import { viewport } from '../camera/viewport.ts';
import type { BoardPoint, Point, Vector4 } from '../geometry.ts';
import { interpolateKeys } from '../interpolation.ts';
import { TOY_FIRED } from '../runaway/moments.ts';
import { clock, isBetween, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { LIGHT_WAVES } from '../workflow/light-waves.ts';
import {
  AGENT_ORB,
  BOARD_FLOAT,
  CALLED_TOOL,
  PACK_TOP,
  panelPlace,
  PUBLISH_BUTTON,
} from '../workflow/placements.ts';
import { exit, type Step, steps } from '../workflow/workflow.ts';
import type { Anchor } from './path-keys.ts';

const NOTHING: Vector4 = [0, 0, 0, 0];

/** A flare where something lands: a click, a finished step, a decision. */
interface Burst {
  readonly time: number;
  readonly at: Anchor;
  readonly radius: number;
  /** It runs along an edge that lies flat, not one that stands. */
  readonly isFlat?: true;
}

const BURST_DURATION = 0.75;

const spot =
  (x: number, y: number, z = 0): Anchor =>
  () => [x, y, z];
const on = ([x, y]: Readonly<Point>, below: number, z: number) =>
  spot(x, y + below, z);
const entrance = ({ x, y }: Step) => spot(x - 2, y + 30);

const finished = (
  step: Step & { runs: readonly [number, number] },
  radius: number,
): Burst => ({
  time: step.runs[1],
  at: () => [...exit(step), 0] satisfies BoardPoint,
  radius,
});

const approveButton: Anchor = () => {
  return [
    steps.approval.x + (viewport.portrait ? 236 : 320),
    panelPlace('approval').y + 112,
    BOARD_FLOAT,
  ];
};

const BURSTS: readonly Burst[] = [
  { time: AT.roomMade, at: spot(1718, 30, 10), radius: 64 },
  {
    time: AT.draftPlaced,
    at: spot(AGENT_ORB[0], 2, 10),
    radius: 96,
    isFlat: true,
  },
  {
    time: AT.publishPressed + 0.03,
    at: on(PUBLISH_BUTTON, 1, BOARD_FLOAT),
    radius: 74,
    isFlat: true,
  },
  { time: AT.triggerPlaced, at: spot(112, 1, 8), radius: 70, isFlat: true },
  finished(steps.order, 34),
  { time: AT.firstTryFailed, at: entrance(steps.stock), radius: 76 },
  { time: AT.secondTryLanded, at: entrance(steps.stock), radius: 40 },
  finished(steps.stock, 40),
  { time: AT.crashed, at: entrance(steps.approval), radius: 84 },
  { time: AT.placeFound, at: entrance(steps.approval), radius: 70 },
  { time: AT.approved - 0.03, at: approveButton, radius: 80, isFlat: true },
  { time: AT.forEachPlaced, at: on(PACK_TOP, 1, 8), radius: 90, isFlat: true },
  { time: AT.split, at: on(PACK_TOP, -24, 30), radius: 120 },
  // This one takes over from the one after it, so it comes first.
  finished(steps.shipment, 34),
  finished(steps.pack, 64),
  { time: AT.toolCalled, at: on(CALLED_TOOL, 1, 8), radius: 70, isFlat: true },
  finished(steps.update, 34),
  finished(steps.email, 34),
];

/** Where the orb gets squashed as it lands or bumps into something. */
interface Impact {
  readonly time: number;
  readonly squash: 'flat' | 'thin';
  readonly amount: number;
}
const IMPACT_DURATION = 0.2;

const IMPACTS: readonly Impact[] = [
  { time: AT.lightsUp, squash: 'flat', amount: 0.36 },
  { time: AT.roomMade, squash: 'thin', amount: 0.34 },
  { time: AT.draftPlaced, squash: 'flat', amount: 0.36 },
  { time: 7.88, squash: 'flat', amount: 0.15 },
  { time: 11.04, squash: 'flat', amount: 0.35 },
  { time: AT.triggerPlaced, squash: 'flat', amount: 0.34 },
  { time: AT.firstTryFailed, squash: 'thin', amount: 0.34 },
  { time: AT.secondTryLanded, squash: 'thin', amount: 0.3 },
  { time: AT.crashed, squash: 'thin', amount: 0.34 },
  { time: AT.fell, squash: 'flat', amount: 0.32 },
  { time: AT.bounced, squash: 'flat', amount: 0.3 },
  { time: AT.settled, squash: 'flat', amount: 0.15 },
  { time: 29.94, squash: 'thin', amount: 0.26 },
  { time: AT.forEachPlaced, squash: 'flat', amount: 0.36 },
  { time: AT.rejoined, squash: 'thin', amount: 0.2 },
  { time: AT.toolCalled, squash: 'flat', amount: 0.34 },
  { time: AT.toolAnswered, squash: 'flat', amount: 0.2 },
  { time: TOY_FIRED, squash: 'thin', amount: 0.3 },
];

/** Where the torch points while the orb looks for its place. */
const TORCH_KEYS = [
  { time: AT.torchLit, x: 640, y: 190 },
  { time: 24.54, x: 560, y: 150 },
  { time: 24.7, x: 330, y: 96 },
  { time: 24.9, x: 112, y: 40 },
  { time: 25.06, x: 112, y: 40 },
  { time: 25.34, x: 442, y: 40 },
  { time: 25.5, x: 442, y: 40 },
  { time: 25.74, x: 690, y: 44 },
  { time: 26.1, x: 690, y: 44 },
] as const;

const underway = <Event extends { readonly time: number }>(
  events: readonly Event[],
  durationOf: (event: Event) => number,
) =>
  events.find(
    (event) =>
      clock.position >= event.time &&
      clock.position < event.time + durationOf(event),
  );

export function burstNow(): Vector4 {
  const burst = underway(BURSTS, () => BURST_DURATION);
  if (!burst) return NOTHING;
  const left = 1 - (clock.position - burst.time) / BURST_DURATION;
  const [x, y, scale] = projectPoint(burst.at());
  const radius = burst.radius * (0.7 + 0.5 * (1 - left ** 3)) * scale;
  return [x, y, burst.isFlat ? -radius : radius, left ** 2.2];
}

export function waveNow(): Vector4 {
  const wave = underway(LIGHT_WAVES, ({ duration }) => duration);
  if (!wave) return NOTHING;
  const share = (clock.position - wave.time) / wave.duration;
  return [...wave.from, wave.reach * share, (1 - share ** 3) * wave.strength];
}

/** How far it is squashed sideways and lengthways. */
export function squashNow(): Point {
  const impact = underway(IMPACTS, () => IMPACT_DURATION);
  if (!impact) return [0, 0];
  const share = (clock.position - impact.time) / IMPACT_DURATION;
  const amount = Math.sin(share * Math.PI) * (1 - share) * impact.amount;
  return impact.squash === 'flat' ? [amount, -amount] : [-amount, amount];
}

/** The torch's beam, and the hole it makes in the dark. Without the torch the hole is around the orb. */
export function torchNow(orbX: number, orbY: number) {
  const isLit = isBetween(AT.torchLit, 26.1);
  const [x, y, scale] = isLit
    ? projectPoint([
        interpolateKeys(TORCH_KEYS, 'x', clock.position),
        interpolateKeys(TORCH_KEYS, 'y', clock.position),
      ])
    : [orbX, orbY, 1];
  const flicker =
    clock.position < 24.7 ? 0.55 + 0.45 * Math.sin(clock.position * 90) : 1;
  const beam: Vector4 = isLit
    ? [x, y, 92 * scale, pulse(24.45, 24.56, 25.8, 26.05) * flicker]
    : [0, 0, 1, 0];
  const opening = Math.exp(Math.max(0, clock.position - 25.82) ** 1.3 * 6);
  const hole: Vector4 = [
    x,
    y,
    (Math.max(viewport.width, viewport.height) / 430) * opening,
    isBetween(AT.powerBack, 26.4)
      ? rise(AT.torchLit, 24.55) * (1 - rise(26.2, 26.4))
      : 0,
  ];
  return { beam, hole };
}
