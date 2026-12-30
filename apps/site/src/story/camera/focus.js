import { RUN_LIST_X } from '../board/workflow.js';
import { clock } from '../clock.js';
import { ease, interpolateKeys } from '../interpolation.js';
import { viewport } from './viewport.js';

function focusKey(time, x, y, radius, blur, orbBlur) {
  return { time, x, y, radius, blur, orbBlur };
}
// Blur grows beyond the radius around the subject.
const BOARD_FLOAT = 50; // parts and the orb hover this far above the board
const FOCUS_KEYS = [
  focusKey(0, 880, 60, 900, 0, 0),
  focusKey(1.9, 880, 60, 900, 0, 0),
  focusKey(2.55, 240, 30, 210, 3.2, 0),
  focusKey(3.05, 330, 30, 210, 3.4, 0),
  focusKey(3.7, 690, 30, 210, 3.4, 0),
  focusKey(4.4, 1600, 30, 240, 3, 0),
  focusKey(5.1, 1530, -160, 330, 2.6, 0),
  focusKey(6.3, 1530, -160, 330, 2.6, 0),
  focusKey(6.8, 1880, 30, 320, 2.6, 0),
  focusKey(7.6, 1840, 30, 300, 3, 0),
  focusKey(8.2, 1580, -110, 330, 2.6, 0),
  focusKey(9, 1580, -100, 330, 2.6, 0),
  focusKey(9.7, 900, -60, 900, 0, 0),
  focusKey(10.4, 1087, -146, 240, 4, 0),
  focusKey(11.4, 1087, -146, 240, 4, 0),
  focusKey(12.1, 900, -60, 900, 0, 0),
  focusKey(12.9, 112, 0, 330, 2.6, 0),
  focusKey(13.8, 112, 0, 300, 2.8, 0),
  focusKey(14.4, -60, 0, 190, 3.4, 0),
  focusKey(15.2, 110, 30, 190, 3.4, 0),
  focusKey(16.1, 420, 30, 190, 3.4, 0),
  focusKey(17.2, 420, 40, 120, 4, 0),
  focusKey(17.9, 440, 100, 130, 4, 0),
  focusKey(20.4, 440, 100, 150, 3.4, 0),
  focusKey(21.3, 600, 30, 900, 0, 0),
  focusKey(25.5, 600, 30, 900, 0, 0),
  focusKey(25.9, 608, 30, 110, 4, 0),
  focusKey(26.2, 650, 30, 260, 2, 0),
  focusKey(27.1, 612, -132, 40, 4.5, 0),
  focusKey(27.6, 846, -130, 200, 4, 0.75),
  focusKey(29.9, 900, -120, 200, 4, 0.75),
  focusKey(30.35, 860, 20, 240, 3.4, 0),
  focusKey(30.9, 1134, -60, 260, 3, 0),
  focusKey(32.3, 1134, -20, 260, 3, 0),
  focusKey(33.2, 1134, 80, 420, 2.2, 0),
  focusKey(34.4, 1250, 60, 300, 3, 0),
  focusKey(35.4, 1490, 30, 200, 3.4, 0),
  focusKey(36.4, 1832, 10, 240, 3.2, 0),
  focusKey(37.5, 1934, 170, 210, 3.2, 0),
  focusKey(38.3, 1934, 200, 210, 3.2, 0),
  focusKey(39, 1760, 0, 560, 2.4, 0),
  focusKey(43.1, 1760, 0, 560, 2.4, 0),
  focusKey(43.7, 1960, -60, 300, 3.2, 0),
  focusKey(44.6, 2160, 30, 200, 3.4, 0),
  focusKey(45.3, 2430, 0, 900, 0, 0),
  focusKey(50.1, RUN_LIST_X + 430, 0, 900, 0, 0),
  focusKey(50.7, RUN_LIST_X + 742, 30, 60, 3.6, 0),
  focusKey(51.15, RUN_LIST_X + 742, 30, 60, 3.6, 0),
  focusKey(51.7, RUN_LIST_X + 470, 170, 300, 2, 0),
  focusKey(52.8, RUN_LIST_X + 470, 170, 900, 0, 0),
  focusKey(55.3, RUN_LIST_X + 470, 170, 900, 0, 0),
];
const focalPlane = { current: undefined };
function updateFocus() {
  focalPlane.current = {
    x: interpolateKeys(FOCUS_KEYS, 'x', clock.position),
    y: interpolateKeys(FOCUS_KEYS, 'y', clock.position),
    r: interpolateKeys(FOCUS_KEYS, 'radius', clock.position),
    blur:
      interpolateKeys(FOCUS_KEYS, 'blur', clock.position) *
      (viewport.portrait ? 0.7 : 1),
    orb:
      interpolateKeys(FOCUS_KEYS, 'orbBlur', clock.position) *
      (viewport.portrait ? 0.5 : 1),
  };
}
const blurAt = (x, y, width = 0, height = 0) =>
  focalPlane.current.blur < 0.05
    ? 0
    : focalPlane.current.blur *
      ease(
        focalPlane.current.r * 0.35,
        focalPlane.current.r * 1.5,
        Math.hypot(
          Math.max(
            x - focalPlane.current.x,
            0,
            focalPlane.current.x - x - width,
          ),
          1.5 *
            Math.max(
              y - focalPlane.current.y,
              0,
              focalPlane.current.y - y - height,
            ),
        ),
      );

export { BOARD_FLOAT, blurAt, focalPlane, updateFocus };
