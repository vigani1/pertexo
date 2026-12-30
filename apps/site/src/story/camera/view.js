import { clock, pointer } from '../clock.js';
import { interpolateKeys } from '../interpolation.js';
import { CAMERA_KEYS } from './shot-keys.js';
import { viewport } from './viewport.js';

/** @type {{view: {x: number, y: number, z: number, rx: number, ry: number, rz: number}, matrix: DOMMatrix}} */
const camera = { view: undefined, matrix: undefined };
function positionCamera() {
  const viewportScale = viewport.portrait
      ? Math.min(viewport.width / 390, viewport.height / 800) // the tallest panels fit between the bar and the words
      : Math.min(viewport.width / 1440, viewport.height / 790),
    sample = (field) => interpolateKeys(CAMERA_KEYS, field, clock.position),
    turn = viewport.portrait ? 0.55 : 1;
  camera.view = {
    x: sample(viewport.portrait ? 'phoneX' : 'x'),
    y: sample(viewport.portrait ? 'phoneY' : 'y'),
    z: sample(viewport.portrait ? 'phoneZoom' : 'zoom') * viewportScale,
    rx:
      sample('tilt') * (clock.position < 2 ? 1 : turn) +
      (viewport.portrait ? 0 : pointer.smoothed[1] * 1.2),
    ry:
      sample('turn') * turn + pointer.smoothed[0] * (viewport.portrait ? 0 : 2),
    rz: sample('roll'),
  };
  const perspective = new DOMMatrix();
  perspective.m34 = -1 / 1500;
  camera.matrix = new DOMMatrix()
    .translate(
      viewport.width * 0.5,
      viewport.height * (viewport.portrait ? 0.385 : 0.4),
    )
    .multiply(perspective)
    .rotate(0, 0, camera.view.rz)
    .rotate(camera.view.rx, 0, 0)
    .rotate(0, camera.view.ry, 0)
    .scale(camera.view.z, camera.view.z, camera.view.z)
    .translate(-camera.view.x, -camera.view.y);
}
const projectPoint = (x, y, z = 0) => {
  const point = camera.matrix.transformPoint(new DOMPoint(x, y, z)),
    depth = Math.max(0.2, point.w);
  return [point.x / depth, point.y / depth, camera.view.z / depth];
};

export { camera, positionCamera, projectPoint };
