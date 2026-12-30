import type { Point } from './geometry.ts';

export const clamp = (value: number, low = 0, high = 1) =>
  Math.min(high, Math.max(low, value));

export const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

export const mixPoint = (from: Point, to: Point, share: number): Point => [
  mix(from[0], to[0], share),
  mix(from[1], to[1], share),
];

/** 0 before `from`, 1 after `to`, and a smooth step between them. */
export function ease(from: number, to: number, time: number) {
  const u = clamp((time - from) / (to - from));
  return u * u * (3 - 2 * u);
}

/** A smooth curve through the keys that never overshoots one. */
export function interpolateKeys<Field extends string>(
  keys: readonly (Readonly<Record<Field, number>> & {
    readonly time: number;
  })[],
  field: Field,
  time: number,
) {
  const next = keys.findIndex((key) => key.time > time);
  const before = keys.at(next < 0 ? -1 : Math.max(0, next - 1));
  const after = keys[next];
  if (before === undefined) throw new Error('A curve needs at least one key.');
  if (after === undefined || next === 0) return before[field];

  type Key = typeof before;
  const slope = (from: Key | undefined, to: Key | undefined) =>
    from && to ? (to[field] - from[field]) / (to.time - from.time) : 0;
  const tangent = (left: number, right: number) =>
    left * right <= 0 ? 0 : (2 * left * right) / (left + right);
  const here = slope(before, after);
  const duration = after.time - before.time;
  const u = (time - before.time) / duration;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * before[field] +
    (u3 - 2 * u2 + u) *
      duration *
      tangent(slope(keys[next - 2], before), here) +
    (3 * u2 - 2 * u3) * after[field] +
    (u3 - u2) * duration * tangent(here, slope(after, keys[next + 1]))
  );
}
