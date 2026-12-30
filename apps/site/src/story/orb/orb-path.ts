import { projectPoint } from '../camera/view.ts';
import { viewport } from '../camera/viewport.ts';
import type { ScreenPoint } from '../geometry.ts';
import { clamp, ease, mix, mixPoint } from '../interpolation.ts';
import { clock, isBetween } from '../timeline/clock.ts';
import {
  DRAWN_BY_ORB,
  pointOnWire,
  positionWorkflow,
  wires,
} from '../workflow/workflow.ts';
import { coverPoint, coverRadius } from './cover-layout.ts';
import { PATH_KEYS, type PathKey } from './path-keys.ts';

const WIRE_RADIUS = 9;

/** On a phone the orb is smaller where it is large. */
function fitted(radius: number) {
  if (!viewport.portrait || radius < 30) return radius;
  return radius * (radius >= 50 ? 0.42 : 0.62);
}

function resolve(key: PathKey) {
  if (key.at === 'cover') return { point: coverPoint(), radius: coverRadius() };
  const point = projectPoint(key.at());
  return { point, radius: fitted(key.radius) * point[2] };
}

function progress({ time, power }: PathKey, from: number) {
  if (power === undefined) return ease(from, time, clock.position);
  const share = clamp((clock.position - from) / (time - from));
  return power >= 1 ? share ** power : 1 - (1 - share) ** (1 / power);
}

/** It carries each wire across, then hops over the card to the next one. */
function followDrawnWire(): ScreenPoint | undefined {
  const index = DRAWN_BY_ORB.findLastIndex(
    ({ drawn }) => clock.position >= drawn[0],
  );
  const wire = DRAWN_BY_ORB[Math.max(0, index)];
  const next = DRAWN_BY_ORB[index + 1];
  if (!wire) return undefined;
  const [start, end] = wire.drawn;
  if (clock.position <= end || !next)
    return projectPoint([
      ...pointOnWire(wire, ease(start, end, clock.position)),
      6,
    ]);
  const share = ease(end, next.drawn[0], clock.position);
  const [x, y] = mixPoint(wire.to, next.from, share);
  const height = wire === wires.stockToApproval ? 96 : 52;
  return projectPoint([x, y - Math.sin(Math.PI * share) * height, 6]);
}

/** Once approved, it slides out along the approved branch. */
const slideToPack = () =>
  projectPoint([
    ...pointOnWire(
      wires.approvalToPack,
      0.03 + ease(30.4, 30.7, clock.position) * 0.79,
    ),
    20,
  ]);

/** Where the orb is on the screen, and its radius there. */
export function sampleOrbPath() {
  positionWorkflow();
  const next = PATH_KEYS.findIndex(({ time }) => time > clock.position);
  const to = PATH_KEYS.at(next);
  const from = PATH_KEYS.at(next < 0 ? -1 : Math.max(0, next - 1));
  if (!from || !to) throw new Error('The orb has no path.');

  const start = resolve(from);
  const end = resolve(to);
  const share = from === to ? 0 : progress(to, from.time);
  const [startX, startY] = start.point;
  const [endX, endY, scale] = end.point;
  const hop =
    to.arc === undefined
      ? Math.min(70, Math.hypot(endX - startX, endY - startY) * 0.16)
      : to.arc * scale;
  const r = Math.exp(mix(Math.log(start.radius), Math.log(end.radius), share));

  const drawing = isBetween(3, 4.46) ? followDrawnWire() : undefined;
  if (drawing)
    return { x: drawing[0], y: drawing[1], r: WIRE_RADIUS * drawing[2] };
  if (isBetween(30.4, 30.7)) {
    const [x, y] = slideToPack();
    return { x, y, r };
  }
  return {
    x: mix(startX, endX, share),
    y: mix(startY, endY, share) - Math.sin(Math.PI * share) * hop,
    r,
  };
}
