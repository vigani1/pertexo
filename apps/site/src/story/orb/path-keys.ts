import type { BoardPoint, Point } from '../geometry.ts';
import { AT } from '../timeline/moments.ts';
import {
  AGENT_ORB,
  BOARD_FLOAT,
  CALLED_TOOL,
  orbPlace,
  PACK_TOP,
  PUBLISH_BUTTON,
} from '../workflow/placements.ts';
import {
  CHOICE_WIDTH,
  type ChoiceGroup,
  choicePlace,
  STEP_CHOICES,
} from '../workflow/step-choices.ts';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  exit,
  type Step,
  steps,
  wires,
} from '../workflow/workflow.ts';

/** A place on the board, read when it is needed: some of them move. */
export type Anchor = () => BoardPoint;

interface Travel {
  readonly time: number;
  /** How high it hops on the way here. Without one the hop fits the distance. */
  readonly arc?: number;
  /** Above 1 it falls towards the place, below 1 it slows down. Without one it eases. */
  readonly power?: number;
}

export type PathKey = Travel &
  ({ readonly at: 'cover' } | { readonly at: Anchor; readonly radius: number });

const spot =
  (x: number, y: number, z: number): Anchor =>
  () => [x, y, z];

const on = ([x, y]: Readonly<Point>, below: number, z: number) =>
  spot(x, y + below, z);

/** Just outside a card, where its wires meet it. */
const before =
  (step: Step): Anchor =>
  () => [step.x - 23, step.y + 30, 20];
const after =
  (step: Step): Anchor =>
  () => {
    const [x, y] = exit(step);
    return [x + 20, y, 20];
  };

const waiting =
  (place: Parameters<typeof orbPlace>[0]): Anchor =>
  () => [...orbPlace(place), BOARD_FLOAT];

/** Above a choice that floats by itself, or at the side of one in a stack. */
const looking =
  (group: ChoiceGroup, index: number): Anchor =>
  () => {
    const choice = STEP_CHOICES[group][index];
    if (!choice)
      throw new Error(`There is no ${group} choice ${String(index)}.`);
    const [x, y, z] = choicePlace(choice);
    return group === 'logic'
      ? [x - 22, y + 28, z + 50]
      : [x + CHOICE_WIDTH * 0.5, y - 19, z + 40];
  };

/** Where the orb is, and how large. While it draws the wires it follows those instead. */
export const PATH_KEYS: readonly PathKey[] = [
  { time: 0, at: 'cover' },
  { time: 0.3, at: 'cover' },
  // down onto the board, and the first wire
  { time: AT.lightsUp, at: spot(112, 30, 8), radius: 30, arc: 0, power: 2 },
  { time: 1.32, at: spot(150, -58, 50), radius: 20, arc: 0, power: 0.5 },
  { time: 1.7, at: spot(172, -64, 50), radius: 18, arc: 0 },
  { time: 2.5, at: spot(CARD_WIDTH, 30, 6), radius: 9, arc: 0, power: 2 },
  { time: 3, at: spot(CARD_WIDTH, 30, 6), radius: 9 },
  { time: 4.46, at: spot(1720, 30, 6), radius: 9 },
  { time: 4.52, at: spot(1720, 30, 6), radius: 9 },
  // it asks the assistant, and puts the new step in
  { time: 5.05, at: waiting('prompt'), radius: 24 },
  { time: 6.25, at: waiting('prompt'), radius: 24 },
  {
    time: AT.roomMade,
    at: before(steps.email),
    radius: 21,
    arc: 20,
    power: 2.2,
  },
  { time: 7.1, at: before(steps.email), radius: 21, arc: 0 },
  { time: 7.38, at: spot(1832, -86, 20), radius: 22, arc: 10 },
  {
    time: AT.draftPlaced,
    at: spot(1832, -21, 20),
    radius: 22,
    arc: 0,
    power: 2.4,
  },
  { time: 7.74, at: spot(1832, -31, 20), radius: 22, arc: 0, power: 0.5 },
  { time: 7.88, at: spot(1832, -21, 20), radius: 22, arc: 0, power: 2 },
  { time: 9.25, at: spot(1832, -21, 20), radius: 22 },
  // it presses Publish
  { time: 10.2, at: on(PUBLISH_BUTTON, -32, BOARD_FLOAT), radius: 16 },
  { time: 10.82, at: on(PUBLISH_BUTTON, -40, BOARD_FLOAT), radius: 16, arc: 0 },
  {
    time: 11.06,
    at: on(PUBLISH_BUTTON, -9, BOARD_FLOAT),
    radius: 16,
    arc: 0,
    power: 2.4,
  },
  {
    time: 11.32,
    at: on(PUBLISH_BUTTON, -42, BOARD_FLOAT),
    radius: 16,
    arc: 0,
    power: 0.45,
  },
  { time: 11.8, at: on(PUBLISH_BUTTON, -36, BOARD_FLOAT), radius: 16, arc: 0 },
  // it picks a trigger
  { time: 12.95, at: looking('trigger', 0), radius: 20, arc: 50 },
  { time: 13.16, at: looking('trigger', 0), radius: 20, arc: 0 },
  { time: 13.42, at: looking('trigger', 1), radius: 20, arc: 26 },
  { time: 13.6, at: looking('trigger', 1), radius: 20, arc: 0 },
  {
    time: AT.triggerPlaced,
    at: spot(112, -21, 20),
    radius: 21,
    arc: 34,
    power: 2.2,
  },
  { time: 13.98, at: spot(112, -30, 20), radius: 21, arc: 0, power: 0.5 },
  // the order settles
  { time: 14.24, at: waiting('order'), radius: 22, arc: 14 },
  { time: 14.68, at: waiting('order'), radius: 22 },
  // through the first step
  { time: 15.02, at: before(steps.order), radius: 21 },
  { time: 15.18, at: before(steps.order), radius: 21 },
  { time: 15.5, at: after(steps.order), radius: 21, arc: 84 },
  // the step that won't answer
  { time: 15.98, at: before(steps.stock), radius: 21, arc: 0 },
  { time: AT.firstTryFailed, at: before(steps.stock), radius: 21 },
  { time: 17.35, at: spot(256, -4, 20), radius: 19, arc: 0 },
  { time: 18.25, at: spot(246, 30, 20), radius: 23, arc: 0 },
  { time: 18.52, at: spot(240, 30, 20), radius: 23, arc: 0 },
  { time: AT.secondTryLanded, at: before(steps.stock), radius: 21, arc: 0 },
  { time: 19.2, at: before(steps.stock), radius: 21 },
  { time: 19.6, at: after(steps.stock), radius: 21, arc: 84 },
  // it hits its head, drops and bounces
  { time: 21.02, at: spot(594, 30, 20), radius: 21, arc: 0 },
  {
    time: AT.crashed,
    at: before(steps.approval),
    radius: 21,
    arc: 0,
    power: 3,
  },
  { time: 21.52, at: spot(612, -2, 20), radius: 21, arc: 0, power: 0.5 },
  { time: AT.fell, at: spot(590, 156, 20), radius: 21, arc: 0, power: 2 },
  { time: 22.1, at: spot(552, 108, 20), radius: 21, arc: 0, power: 0.5 },
  { time: AT.bounced, at: spot(516, 156, 20), radius: 21, arc: 0, power: 2 },
  { time: 22.48, at: spot(494, 140, 20), radius: 21, arc: 0, power: 0.5 },
  { time: AT.settled, at: spot(472, 156, 20), radius: 21, arc: 0, power: 2 },
  // it looks for its place
  {
    time: AT.powerBack,
    at: spot(440, 156, 20),
    radius: 21,
    arc: 0,
    power: 0.6,
  },
  { time: 24.52, at: spot(440, 156, 20), radius: 21, arc: 0 },
  { time: 24.92, at: spot(236, -74, 40), radius: 21, arc: 10 },
  { time: 25.06, at: spot(228, -76, 40), radius: 21, arc: 0 },
  { time: 25.36, at: spot(372, -78, 40), radius: 21, arc: 10 },
  { time: 25.5, at: spot(384, -78, 40), radius: 21, arc: 0 },
  { time: AT.placeFound, at: before(steps.approval), radius: 21, arc: 0 },
  { time: 26.25, at: before(steps.approval), radius: 21 },
  // it waits for a person
  { time: 26.8, at: waiting('approval'), radius: 30 },
  { time: 29.94, at: waiting('approval'), radius: 30 },
  // on to the step that repeats, and what could go there
  { time: 30.2, at: before(steps.approval), radius: 21, arc: 26 },
  {
    time: 30.4,
    at: spot(
      wires.approvalToPack.from[0] + 6,
      wires.approvalToPack.from[1],
      20,
    ),
    radius: 15,
    arc: 96,
  },
  { time: 30.7, at: before(steps.pack), radius: 21, arc: 0 },
  { time: 30.98, at: looking('logic', 0), radius: 20, arc: 10 },
  { time: 31.2, at: looking('logic', 0), radius: 20, arc: 0 },
  { time: 31.36, at: looking('logic', 1), radius: 20, arc: 8 },
  { time: 31.54, at: looking('logic', 1), radius: 20, arc: 0 },
  { time: 31.7, at: looking('logic', 2), radius: 20, arc: 8 },
  { time: 31.86, at: looking('logic', 2), radius: 20, arc: 0 },
  {
    time: AT.forEachPlaced,
    at: on(PACK_TOP, -22, 30),
    radius: 24,
    arc: 40,
    power: 2.4,
  },
  { time: AT.split, at: on(PACK_TOP, -24, 30), radius: 24, arc: 0 },
  // the items are done
  { time: 34, at: after(steps.pack), radius: 21, arc: 0 },
  { time: 34.9, at: after(steps.pack), radius: 21, arc: 0 },
  { time: 35.16, at: before(steps.shipment), radius: 21, arc: 0 },
  { time: 35.28, at: before(steps.shipment), radius: 21 },
  { time: 35.58, at: after(steps.shipment), radius: 21, arc: 84 },
  { time: 35.84, at: before(steps.update), radius: 21, arc: 0 },
  { time: 35.95, at: before(steps.update), radius: 21 },
  // the agent thinks, calls a tool and writes
  { time: 36.32, at: on(AGENT_ORB, 0, 20), radius: 26, arc: 30 },
  { time: 37.08, at: on(AGENT_ORB, 0, 20), radius: 26, arc: 0 },
  { time: 37.24, at: spot(1832, CARD_HEIGHT, 8), radius: 13, arc: 0, power: 2 },
  {
    time: AT.toolCalled,
    at: on(CALLED_TOOL, -15, 10),
    radius: 15,
    arc: 0,
    power: 1,
  },
  { time: 37.68, at: on(CALLED_TOOL, -34, 10), radius: 16, arc: 0, power: 0.5 },
  {
    time: AT.toolAnswered,
    at: on(CALLED_TOOL, -16, 10),
    radius: 16,
    arc: 0,
    power: 2,
  },
  { time: 38.4, at: on(CALLED_TOOL, -16, 10), radius: 16, arc: 0 },
  { time: 38.64, at: spot(1832, CARD_HEIGHT, 8), radius: 14, arc: 0 },
  { time: 38.82, at: on(AGENT_ORB, 0, 20), radius: 27, arc: 0, power: 0.6 },
  { time: 43.6, at: on(AGENT_ORB, 0, 20), radius: 27, arc: 0 },
  // the email, then the run and every run
  { time: 43.86, at: after(steps.update), radius: 21, arc: 20 },
  { time: 44.34, at: before(steps.email), radius: 21, arc: 0 },
  { time: 44.46, at: before(steps.email), radius: 21 },
  { time: 44.76, at: after(steps.email), radius: 21, arc: 84 },
  { time: 45.7, at: waiting('run'), radius: 40 },
  { time: 47.8, at: waiting('run'), radius: 40 },
  { time: 48.9, at: waiting('runList'), radius: 50 },
  { time: AT.ending, at: waiting('runList'), radius: 50 },
  // back to the cover
  { time: 54.5, at: 'cover' },
];
