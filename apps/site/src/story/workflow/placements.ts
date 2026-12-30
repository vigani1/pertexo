import { viewport } from '../camera/viewport.ts';
import type { Point } from '../geometry.ts';
import { RUN_LIST_X, RUN_PANEL_X, steps, tools } from './workflow.ts';

/** Panels float this far above the board. */
export const BOARD_FLOAT = 50;

/** Something that sits elsewhere on a phone. */
interface Placed<Place> {
  readonly desktop: Place;
  readonly phone: Place;
}

interface PanelPlace {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  /** About how tall it is, for the panels that go out of focus. */
  readonly height?: number;
}

const PANELS = {
  toolbar: {
    desktop: { x: 400, y: -184, width: 766 },
    phone: { x: 796, y: -184, width: 370 },
  },
  assistant: {
    desktop: { x: 1330, y: -286, width: 372, height: 244 },
    phone: { x: 1654, y: -316, width: 356, height: 244 },
  },
  order: {
    desktop: { x: -262, y: -34, width: 206 },
    phone: { x: -172, y: -176, width: 206 },
  },
  retry: {
    desktop: { x: 330, y: 96, width: 268, height: 220 },
    phone: { x: 308, y: 96, width: 268, height: 220 },
  },
  approval: {
    desktop: { x: 660, y: -196, width: 372, height: 128 },
    phone: { x: 594, y: -196, width: 356, height: 128 },
  },
  output: {
    desktop: { x: 1912, y: -214, width: 338 },
    phone: { x: 1664, y: -214, width: 336 },
  },
  run: {
    desktop: { x: RUN_PANEL_X, y: -206, width: 800 },
    phone: { x: RUN_PANEL_X, y: -206, width: 356 },
  },
  runList: {
    desktop: { x: RUN_LIST_X, y: -206, width: 870 },
    phone: { x: RUN_LIST_X, y: -206, width: 380 },
  },
  notice: {
    desktop: { x: RUN_LIST_X + 252, y: 96, width: 440, height: 120 },
    phone: { x: RUN_LIST_X + 12, y: 150, width: 356, height: 120 },
  },
} satisfies Record<string, Placed<PanelPlace>>;

type PanelName = keyof typeof PANELS;
export const PANEL_NAMES = Object.keys(PANELS) as PanelName[];

/** Where the orb waits beside something. */
const ORB_PLACES = {
  prompt: { desktop: [1752, -150], phone: [1662, -24] },
  order: { desktop: [-150, -62], phone: [-69, -202] },
  approval: { desktop: [606, -132], phone: [656, -232] },
  run: {
    desktop: [RUN_PANEL_X + 62, -126],
    phone: [RUN_PANEL_X + 36, -160],
  },
  runList: {
    desktop: [RUN_LIST_X + 742, 40],
    phone: [RUN_LIST_X + 322, -168],
  },
} satisfies Record<string, Placed<Point>>;

/** Small labels, placed by their middle. */
const LABEL_PLACES = {
  quiet: { desktop: [-159, 134], phone: [-69, -8] },
  itemCount: { desktop: [1134, -18], phone: [1134, -18] },
  day: { desktop: [606, -78], phone: [712, -236] },
} satisfies Record<string, Placed<Point>>;

type LabelName = keyof typeof LABEL_PLACES;
export const LABEL_NAMES = Object.keys(LABEL_PLACES) as LabelName[];

const layout = () => (viewport.portrait ? 'phone' : 'desktop');

export const panelPlace = <Name extends PanelName>(
  name: Name,
): (typeof PANELS)[Name]['desktop'] => PANELS[name][layout()];
export const orbPlace = (name: keyof typeof ORB_PLACES): Point =>
  ORB_PLACES[name][layout()];
export const labelPlace = (name: LabelName): Point =>
  LABEL_PLACES[name][layout()];

/** On top of the agent's card, where it thinks and writes. */
export const AGENT_ORB: Point = [1832, -23];
/** The middle of the top edge of the Publish button. */
export const PUBLISH_BUTTON: Point = [1087, -163];
/** The middle of the top edge of the tool the agent calls. */
export const CALLED_TOOL: Point = [tools.findOrders.x + 88, tools.findOrders.y];

const { x: packX, width: packWidth } = steps.pack;
/** The middle of the top edge of the step that repeats. */
export const PACK_TOP: Point = [packX + packWidth / 2, 0];
