import { blurAt } from '../camera/focus.ts';
import { projectPoint } from '../camera/view.ts';
import { viewport } from '../camera/viewport.ts';
import { ease, mix } from '../interpolation.ts';
import { clock, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import {
  WIRE_NAMES,
  type Wire,
  type WireName,
  wireBends,
  wires,
} from './workflow.ts';

/** From here on the wires show the run instead of being drawn. */
const EDITING_ENDS = 10.7;

/** What the graphics card draws the wires from, in the order of WIRE_NAMES. */
export const wireBuffers = {
  /** Four points of a curve each, on the screen. */
  curves: new Float32Array(WIRE_NAMES.length * 8),
  /** How large things are at both ends. */
  depths: new Float32Array(WIRE_NAMES.length * 2),
  /** How far it is lit and how strongly, and the blur at both ends. */
  light: new Float32Array(WIRE_NAMES.length * 4),
  /** How much of the plain line is there, and how strongly. */
  plain: new Float32Array(WIRE_NAMES.length * 4),
};

const CARRIED: Record<WireName, () => number> = {
  orderToStock: () => rise(15.4, 15.95),
  // The power goes before it arrives, and it waits there until that is back.
  stockToApproval: () =>
    clock.position < AT.crashed
      ? 0.78 * rise(19.6, 21.35)
      : mix(0.78, 1, rise(25.95, 26.3)),
  approvalToPack: () => rise(30.32, 30.68),
  shipmentToNext: () => rise(35.52, 35.84),
  approvalToStop: () => 0,
  emailToRun: () => rise(44.72, 45.4),
  updateToEmail: () => rise(43.84, 44.3),
  updateToFindOrders: () => rise(37.22, AT.toolCalled),
  updateToNotifyTeam: () => 0,
  packToShipment: () => rise(34.86, 35.14),
};

/** How far the run has come along a wire. */
export const carriedAlong = (name: WireName) => CARRIED[name]();

export const drawnShare = ({ drawn }: Wire) =>
  ease(drawn[0], drawn[1], clock.position);

/** The rejected branch leaves the board once the order is approved. */
export const branchLeft = (name: WireName) =>
  name === 'approvalToStop' ? 1 - rise(30.3, 30.8) : 1;

/** On a phone the runaway takes the room of the wire above it. */
const makesRoom = (name: WireName) =>
  viewport.portrait && name === 'shipmentToNext'
    ? 1 - pulse(40.62, 40.75, 42.95, 43.1)
    : 1;

/** A wire glows as it is drawn, and again when the assistant's step joins it. */
function drawingGlow(name: WireName, drawn: number) {
  const [, end] = wires[name].drawn;
  const fresh = drawn * (1 - rise(end + 0.1, end + 1.1));
  const joinsDraft = name === 'shipmentToNext' || name === 'updateToEmail';
  const joined = joinsDraft
    ? pulse(
        AT.draftPlaced,
        AT.draftPlaced + 0.12,
        AT.draftPlaced + 0.5,
        AT.draftPlaced + 1.3,
      )
    : 0;
  return Math.max(fresh, joined);
}

function runningGlow(name: WireName, power: number) {
  if (clock.position >= AT.ending) return 0;
  const share =
    name === 'emailToRun'
      ? 0.7
      : 'hangs' in wires[name]
        ? 1 - rise(38.7, 39)
        : 1;
  return power * (1 - rise(45.7, 46.3)) * makesRoom(name) * share;
}

function updateCurve(index: number, wire: Wire) {
  const { curves, depths } = wireBuffers;
  const [first, second] = wireBends(wire);
  [wire.from, first, second, wire.to].forEach((point, place) => {
    const [x, y, scale] = projectPoint(point);
    curves.set([x, y], index * 8 + place * 2);
    if (place % 3 === 0) depths[index * 2 + place / 3] = Math.min(4, scale);
  });
}

export function updateWires() {
  const outage = pulse(AT.powerLost, 21.62, 25.82, 26.1);
  WIRE_NAMES.forEach((name, index) => {
    const wire: Wire = wires[name];
    updateCurve(index, wire);
    const drawn = drawnShare(wire);
    const carried = carriedAlong(name);
    const editing = clock.position < EDITING_ENDS;
    const lit = editing
      ? drawingGlow(name, drawn)
      : carried > 0
        ? runningGlow(name, 1 - outage)
        : 0;
    wireBuffers.light.set(
      [
        editing ? drawn : carried,
        lit,
        blurAt(wire.from) / 5,
        blurAt(wire.to) / 5,
      ],
      index * 4,
    );
    const toolsLeft = wire.hangs ? 1 - rise(42.6, 43) : 1;
    const plain =
      0.62 *
      (1 - rise(45.5, 46.1)) *
      (1 - outage * 0.9) *
      toolsLeft *
      makesRoom(name) *
      branchLeft(name);
    wireBuffers.plain.set([drawn, drawn > 0 ? plain : 0], index * 4);
  });
}
