import { ease } from '../interpolation.ts';

/**
 * The whole story is a function of one clock, and the page's scroll position
 * sets it. `elapsed` keeps running, for the few things that never hold still.
 */
export const clock = { position: 0, elapsed: 2, rate: 0 };

/** Goes smoothly from 0 to 1 between two moments. */
export const rise = (from: number, to: number) =>
  ease(from, to, clock.position);

/** Rises to 1 between the first two moments and falls back between the last two. */
export const pulse = (
  from: number,
  full: number,
  fading: number,
  gone: number,
) => rise(from, full) * (1 - rise(fading, gone));

export const isBetween = (from: number, to: number) =>
  clock.position > from && clock.position < to;

/** Behind the cover every part is painted once, unseen, so nothing stutters when it first appears. */
export const isPrepainting = () => clock.position < 0.4;

/** What changes one after another, from the start of the story on. */
export type Changes<Change> = readonly [
  Change & { readonly at: number },
  ...(Change & { readonly at: number })[],
];

/** The latest change that has happened, and the one it took over from. */
export function latestChange<Change>(changes: Changes<Change>) {
  const index = changes.findLastIndex(({ at }) => clock.position >= at);
  return {
    now: changes[index] ?? changes[0],
    before: changes[index - 1] ?? changes[0],
  };
}
