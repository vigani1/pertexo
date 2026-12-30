import { blurAt } from '../camera/focus.js';
import { projectPoint } from '../camera/view.js';
import { viewport } from '../camera/viewport.js';
import { clock, pulse, storyEase } from '../clock.js';
import { ease, mix } from '../interpolation.js';
import {
  PLACE_DRAFT,
  WIRE_DRAW_TIMES,
  connections,
  wireControlPoints,
} from './workflow.js';

const CURVE_POINTS = new Float32Array(80),
  WIRE_LIGHT = new Float32Array(40),
  WIRE_DEPTH = new Float32Array(20),
  PLAIN_WIRES = new Float32Array(40);
function wireProgress(i) {
  return [
    storyEase(15.4, 15.95),
    clock.position < 21.4
      ? 0.78 * storyEase(19.6, 21.35)
      : clock.position < 25.95
        ? 0.78
        : mix(0.78, 1, storyEase(25.95, 26.3)),
    storyEase(30.32, 30.68),
    storyEase(35.52, 35.84),
    0,
    storyEase(44.72, 45.4),
    storyEase(43.84, 44.3),
    storyEase(37.22, 37.5),
    0,
    storyEase(34.86, 35.14),
  ][i];
}
function updateConnections() {
  const off = pulse(21.44, 21.62, 25.82, 26.1),
    gone = 1 - storyEase(45.7, 46.3);
  connections.forEach((e, i) => {
    [e.a, ...wireControlPoints(e), e.b].forEach((p, j) => {
      const q = projectPoint(...p);
      CURVE_POINTS[i * 8 + j * 2] = q[0];
      CURVE_POINTS[i * 8 + j * 2 + 1] = q[1];
      if (j % 3 === 0) WIRE_DEPTH[i * 2 + j / 3] = Math.min(4, q[2]);
    });
    const made = ease(...WIRE_DRAW_TIMES[i], clock.position),
      fresh =
        clock.position < 10.7
          ? made *
            (1 -
              storyEase(
                WIRE_DRAW_TIMES[i][1] + 0.1,
                WIRE_DRAW_TIMES[i][1] + 1.1,
              ))
          : 0,
      f = wireProgress(i),
      rack = i === 7 || i === 8 ? 1 - storyEase(42.6, 43) : 1,
      joined =
        i === 3 || i === 6
          ? pulse(
              PLACE_DRAFT,
              PLACE_DRAFT + 0.12,
              PLACE_DRAFT + 0.5,
              PLACE_DRAFT + 1.3,
            )
          : 0;
    const hid =
      viewport.portrait && i === 3 ? 1 - pulse(40.62, 40.75, 42.95, 43.1) : 1;
    WIRE_LIGHT[i * 4] = clock.position < 10.7 ? made : f;
    WIRE_LIGHT[i * 4 + 1] =
      clock.position < 10.7
        ? Math.max(fresh, joined)
        : f > 0 && clock.position < 52.8
          ? (1 - off) *
            gone *
            hid *
            (i === 5 ? 0.7 : i === 7 || i === 8 ? 1 - storyEase(38.7, 39) : 1)
          : 0;
    WIRE_LIGHT[i * 4 + 2] = blurAt(...e.a) / 5;
    WIRE_LIGHT[i * 4 + 3] = blurAt(...e.b) / 5;
    PLAIN_WIRES[i * 4] = made;
    PLAIN_WIRES[i * 4 + 1] =
      made > 0
        ? 0.62 *
          (1 - storyEase(45.5, 46.1)) *
          (1 - off * 0.9) *
          rack *
          hid *
          (i === 4 ? 1 - storyEase(30.3, 30.8) : 1)
        : 0;
  });
}

export {
  CURVE_POINTS,
  PLAIN_WIRES,
  WIRE_DEPTH,
  WIRE_LIGHT,
  updateConnections,
  wireProgress,
};
