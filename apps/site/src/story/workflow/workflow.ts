import type { IconName } from '../markup/icons.ts';
import { clock } from '../timeline/clock.ts';
import { at, type Point, type Span } from '../geometry.ts';
import { clamp } from '../interpolation.ts';
import { AT } from '../timeline/moments.ts';

/** A step card. Sizes are the editor's own. */
export interface Step {
  x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly icon: IconName;
  readonly tone: '' | 'aqua' | 'violet';
  readonly name: string;
  readonly type: string;
  /** When it runs. The step that stops the run never does. */
  readonly runs?: Span;
}

export const CARD_WIDTH = 224;
export const CARD_HEIGHT = 62;
/** Where a wire meets a card, below its top edge. */
const PORT_Y = 30;
const APPROVED_PORT_Y = 79;
const REJECTED_PORT_Y = 104;
export const RUN_PANEL_X = 2490;
export const RUN_LIST_X = 3550;
const EMAIL_X = 1720;

const card = {
  y: 0,
  width: CARD_WIDTH,
  height: CARD_HEIGHT,
  tone: '',
} as const;

export const steps = {
  order: {
    ...card,
    x: 0,
    icon: 'webhook',
    tone: 'aqua',
    name: 'New order',
    type: 'Webhook',
    runs: [15, 15.45],
  },
  stock: {
    ...card,
    x: 330,
    icon: 'globe',
    name: 'Check stock',
    type: 'HTTP request',
    runs: [15.98, 19.55],
  },
  approval: {
    ...card,
    x: 660,
    height: 120,
    icon: 'hand',
    tone: 'violet',
    name: 'Approve order',
    type: 'Approval',
    runs: [26.6, 30.3],
  },
  shipment: {
    ...card,
    x: 1390,
    icon: 'globe',
    name: 'Create shipment',
    type: 'HTTP request',
    runs: [35.08, 35.55],
  },
  email: {
    ...card,
    x: EMAIL_X,
    icon: 'mail',
    name: 'Email customer',
    type: 'Send email',
    runs: [44.3, 44.7],
  },
  stop: {
    ...card,
    x: 990,
    y: 262,
    icon: 'octagon-x',
    name: 'Stop run',
    type: 'Finish',
  },
  update: {
    ...card,
    x: EMAIL_X,
    icon: 'sparkles',
    name: 'Write update',
    type: 'Agent',
    runs: [35.85, 43.8],
  },
  pack: {
    ...card,
    x: 990,
    width: 288,
    height: 216,
    icon: 'repeat',
    tone: 'violet',
    name: 'Pack each item',
    type: 'For each',
    runs: [30.7, 34.86],
  },
} satisfies Record<string, Step>;

export type StepName = keyof typeof steps;
/** Every step, in the order the page holds its cards. */
export const STEP_NAMES = Object.keys(steps) as StepName[];

const entrance = (step: Step, below = PORT_Y): Point => [
  step.x,
  step.y + below,
];
export const exit = (step: Step, below = PORT_Y): Point => [
  step.x + step.width,
  step.y + below,
];

export interface Tool {
  readonly x: number;
  readonly y: number;
}
export const TOOL_WIDTH = 176;
export const TOOL_HEIGHT = 62;
/** The agent's tools hang under its card. */
export const tools = {
  findOrders: { x: 1846, y: 134 },
  notifyTeam: { x: 1642, y: 134 },
} satisfies Record<string, Tool>;

export interface Wire {
  readonly from: Point;
  readonly to: Point;
  /** Runs down to a tool instead of across to a step. */
  readonly hangs?: true;
  /** When it is pulled across. */
  readonly drawn: Span;
}

const toTool = ({ x, y }: Tool, drawn: Span): Wire => ({
  from: [steps.update.x + CARD_WIDTH / 2, CARD_HEIGHT],
  to: [x + TOOL_WIDTH / 2, y],
  hangs: true,
  drawn,
});

export const wires = {
  orderToStock: {
    from: exit(steps.order),
    to: entrance(steps.stock),
    drawn: [3, 3.2],
  },
  stockToApproval: {
    from: exit(steps.stock),
    to: entrance(steps.approval),
    drawn: [3.32, 3.52],
  },
  approvalToPack: {
    from: exit(steps.approval, APPROVED_PORT_Y),
    to: entrance(steps.pack),
    drawn: [3.64, 3.84],
  },
  /** Leads to the assistant's step once that is there. */
  shipmentToNext: {
    from: exit(steps.shipment),
    to: entrance(steps.email),
    drawn: [4.28, 4.46],
  },
  approvalToStop: {
    from: exit(steps.approval, REJECTED_PORT_Y),
    to: entrance(steps.stop),
    drawn: [3.64, 3.94],
  },
  emailToRun: {
    from: exit(steps.email),
    to: [RUN_PANEL_X - 10, PORT_Y],
    drawn: [44.5, 44.9],
  },
  updateToEmail: {
    from: exit(steps.update),
    to: entrance(steps.email),
    drawn: [AT.draftPlaced, AT.draftPlaced + 0.1],
  },
  updateToFindOrders: toTool(tools.findOrders, [36.2, 36.5]),
  updateToNotifyTeam: toTool(tools.notifyTeam, [36.3, 36.6]),
  packToShipment: {
    from: exit(steps.pack),
    to: entrance(steps.shipment),
    drawn: [3.96, 4.16],
  },
} satisfies Record<string, Wire>;

export type WireName = keyof typeof wires;
/** Every wire, in the order the graphics card holds them. */
export const WIRE_NAMES = Object.keys(wires) as WireName[];
/** The wires the orb pulls across, one after another. */
export const DRAWN_BY_ORB: readonly Wire[] = [
  wires.orderToStock,
  wires.stockToApproval,
  wires.approvalToPack,
  wires.packToShipment,
  wires.shipmentToNext,
];

/** Email customer moves aside so the assistant can add Write update. */
export function positionWorkflow() {
  const { email, update } = steps;
  const moved = 1 - (1 - clamp((clock.position - AT.roomMade) / 0.5)) ** 3;
  email.x = EMAIL_X + 330 * moved;
  wires.shipmentToNext.to[0] =
    clock.position < AT.draftPlaced ? email.x : update.x;
  wires.emailToRun.from[0] = email.x + CARD_WIDTH;
  wires.updateToEmail.to[0] = email.x;
}

/** The two points that bend a wire. */
export function wireBends({ from, to, hangs }: Wire): [Point, Point] {
  const across = (to[0] - from[0]) * 0.5;
  const down = (to[1] - from[1]) * 0.55;
  return hangs
    ? [
        [from[0], from[1] + down],
        [to[0], to[1] - down],
      ]
    : [
        [from[0] + across, from[1]],
        [to[0] - across, to[1]],
      ];
}

/** A wire as an SVG path. */
export function wireRoute(wire: Wire) {
  const [first, second] = wireBends(wire);
  const point = ([x, y]: Point) => at(x, y);
  return `M${point(wire.from)} C${point(first)} ${point(second)} ${point(wire.to)}`;
}

/** The place a share of the way along a wire. */
export function pointOnWire(wire: Wire, share: number): Point {
  const [first, second] = wireBends(wire);
  const rest = 1 - share;
  const along = (axis: 0 | 1) =>
    wire.from[axis] * rest * rest * rest +
    first[axis] * 3 * rest * rest * share +
    second[axis] * 3 * rest * share * share +
    wire.to[axis] * share * share * share;
  return [along(0), along(1)];
}

/** One order changes twice before the run starts. */
export const ORDER_UPDATES = [
  { time: 14.02, itemCount: 180 },
  { time: 14.27, itemCount: 196 },
  { time: 14.51, itemCount: 200 },
] as const;
