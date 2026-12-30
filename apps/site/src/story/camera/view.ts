import { clock } from '../timeline/clock.ts';
import type { ScreenPoint } from '../geometry.ts';
import { interpolateKeys } from '../interpolation.ts';
import { pointer } from '../visitor.ts';
import { CAMERA_KEYS } from './shot-keys.ts';
import { viewport } from './viewport.ts';

const EYE_DISTANCE = 1500;

export const camera = {
  x: 0,
  y: 0,
  zoom: 1,
  /** From the board to the screen. */
  matrix: new DOMMatrix(),
};

export function positionCamera() {
  const { width, height, portrait } = viewport;
  const now = (field: Exclude<keyof (typeof CAMERA_KEYS)[number], 'time'>) =>
    interpolateKeys(CAMERA_KEYS, field, clock.position);
  // On a phone the tallest panels fit between the bar and the words.
  const fit = portrait
    ? Math.min(width / 390, height / 800)
    : Math.min(width / 1440, height / 790);
  const swing = portrait ? 0.55 : 1;
  const [leanX, leanY] = portrait ? [0, 0] : pointer.smoothed;
  camera.x = now(portrait ? 'phoneX' : 'x');
  camera.y = now(portrait ? 'phoneY' : 'y');
  camera.zoom = now(portrait ? 'phoneZoom' : 'zoom') * fit;
  const tilt = now('tilt') * (clock.position < 2 ? 1 : swing) + leanY * 1.2;
  const turn = now('turn') * swing + leanX * 2;

  const perspective = new DOMMatrix();
  perspective.m34 = -1 / EYE_DISTANCE;
  camera.matrix = new DOMMatrix()
    .translate(width * 0.5, height * (portrait ? 0.385 : 0.4))
    .multiply(perspective)
    .rotate(0, 0, now('roll'))
    .rotate(tilt, 0, 0)
    .rotate(0, turn, 0)
    .scale(camera.zoom, camera.zoom, camera.zoom)
    .translate(-camera.x, -camera.y);
}

export function projectPoint([x, y, z = 0]: readonly [
  x: number,
  y: number,
  z?: number,
]): ScreenPoint {
  const point = camera.matrix.transformPoint(new DOMPoint(x, y, z));
  const depth = Math.max(0.2, point.w);
  return [point.x / depth, point.y / depth, camera.zoom / depth];
}
