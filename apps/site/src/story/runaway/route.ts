import { viewport } from '../camera/viewport.ts';
import type { Point } from '../geometry.ts';
import { clamp, ease, mixPoint } from '../interpolation.ts';
import { clock } from '../timeline/clock.ts';
import { RUNAWAY } from './moments.ts';

interface Route {
  /** Which way it runs: 1 to the right, -1 to the left. */
  readonly direction: 1 | -1;
  readonly start: Point;
  /** Where it has crept to when it bolts. */
  readonly crept: Point;
  readonly bend: Point;
  readonly end: Point;
  /** Where the toy gun is held. */
  readonly gun: Point;
}

const DESKTOP: Route = {
  direction: -1,
  start: [1668, 140],
  crept: [1572, 126],
  bend: [1330, 160],
  end: [1384, -116],
  gun: [1712, -126],
};
const PHONE: Route = {
  direction: 1,
  start: [1700, 226],
  crept: [1722, 226],
  bend: [1850, 318],
  end: [1908, 266],
  gun: [1680, 36],
};

export const escapeRoute = () => (viewport.portrait ? PHONE : DESKTOP);

/** Where the message is along its way. */
export function messagePlace({ start, crept, bend, end }: Route): Point {
  if (clock.position < RUNAWAY.bolts)
    return mixPoint(
      start,
      crept,
      ease(RUNAWAY.tiptoes, RUNAWAY.looksBack, clock.position),
    );
  const run = RUNAWAY.frozen - RUNAWAY.bolts;
  const share = clamp((clock.position - RUNAWAY.bolts) / run) ** 1.35;
  return mixPoint(
    mixPoint(crept, bend, share),
    mixPoint(bend, end, share),
    share,
  );
}

/** Overshoots and settles, like something let go. */
export const spring = (from: number, stiffness: number, speed: number) =>
  clock.position < from
    ? 0
    : 1 -
      Math.exp(-(clock.position - from) * stiffness) *
        Math.cos((clock.position - from) * speed);
