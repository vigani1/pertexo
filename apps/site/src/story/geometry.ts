/** A place on the board or the screen. */
export type Point = [x: number, y: number];
/** A place on the board, and how far it floats above it. */
export type BoardPoint = readonly [x: number, y: number, z: number];
/** A projected place, and how large things appear there. */
export type ScreenPoint = readonly [x: number, y: number, scale: number];
export type Vector4 = readonly [number, number, number, number];
/** When something starts and ends, in story seconds. */
export type Span = readonly [from: number, to: number];

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const TAU = Math.PI * 2;

export const px = (length: number) => `${String(length)}px`;
export const percent = (share: number) => `${String(share)}%`;
/** A coordinate short enough for an attribute written on every frame. */
export const short = (value: number, digits = 1) => value.toFixed(digits);
/** `x y`, as an SVG path writes a point. */
export const at = (x: number, y: number) => `${String(x)} ${String(y)}`;
export const shortAt = (x: number, y: number) => `${short(x)} ${short(y)}`;

/** Turns a point around the origin. */
export const rotate = (angle: number, x: number, y: number): Point => [
  Math.cos(angle) * x - Math.sin(angle) * y,
  Math.sin(angle) * x + Math.cos(angle) * y,
];
