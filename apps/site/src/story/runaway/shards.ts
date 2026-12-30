import type { Point } from '../geometry.ts';

/** The bits of ice that fly off: which way, and how big. */
export const SHARDS: readonly {
  readonly toward: Readonly<Point>;
  readonly size: number;
}[] = [
  { toward: [-1, 0.2], size: 9 },
  { toward: [-0.7, -0.8], size: 7 },
  { toward: [0.1, -1], size: 10 },
  { toward: [0.8, -0.6], size: 7 },
  { toward: [1, 0.3], size: 8 },
  { toward: [0.4, 0.9], size: 6 },
  { toward: [-0.5, 0.9], size: 8 },
];
