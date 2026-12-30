import type { Point } from './geometry.ts';

export const reducedMotion = matchMedia(
  '(prefers-reduced-motion: reduce)',
).matches;

/** Where the mouse is, from -1 to 1 across the stage. */
export const pointer: { target: Point; smoothed: Point; present: boolean } = {
  target: [0, 0],
  smoothed: [0, 0],
  present: false,
};
