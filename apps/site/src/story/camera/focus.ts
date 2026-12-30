import { clock } from '../timeline/clock.ts';
import type { Rect } from '../geometry.ts';
import { ease, interpolateKeys } from '../interpolation.ts';
import { RUN_LIST_X } from '../workflow/workflow.ts';
import { viewport } from './viewport.ts';

const focusKey = (
  time: number,
  [x, y]: readonly [x: number, y: number],
  /** Everything this near the subject is sharp. */
  radius: number,
  [blur, orbBlur]: readonly [board: number, orb: number],
) => ({ time, x, y, radius, blur, orbBlur });

const FOCUS_KEYS = [
  focusKey(0, [880, 60], 900, [0, 0]),
  focusKey(1.9, [880, 60], 900, [0, 0]),
  focusKey(2.55, [240, 30], 210, [3.2, 0]),
  focusKey(3.05, [330, 30], 210, [3.4, 0]),
  focusKey(3.7, [690, 30], 210, [3.4, 0]),
  focusKey(4.4, [1600, 30], 240, [3, 0]),
  focusKey(5.1, [1530, -160], 330, [2.6, 0]),
  focusKey(6.3, [1530, -160], 330, [2.6, 0]),
  focusKey(6.8, [1880, 30], 320, [2.6, 0]),
  focusKey(7.6, [1840, 30], 300, [3, 0]),
  focusKey(8.2, [1580, -110], 330, [2.6, 0]),
  focusKey(9, [1580, -100], 330, [2.6, 0]),
  focusKey(9.7, [900, -60], 900, [0, 0]),
  focusKey(10.4, [1087, -146], 240, [4, 0]),
  focusKey(11.4, [1087, -146], 240, [4, 0]),
  focusKey(12.1, [900, -60], 900, [0, 0]),
  focusKey(12.9, [112, 0], 330, [2.6, 0]),
  focusKey(13.8, [112, 0], 300, [2.8, 0]),
  focusKey(14.4, [-60, 0], 190, [3.4, 0]),
  focusKey(15.2, [110, 30], 190, [3.4, 0]),
  focusKey(16.1, [420, 30], 190, [3.4, 0]),
  focusKey(17.2, [420, 40], 120, [4, 0]),
  focusKey(17.9, [440, 100], 130, [4, 0]),
  focusKey(20.4, [440, 100], 150, [3.4, 0]),
  focusKey(21.3, [600, 30], 900, [0, 0]),
  focusKey(25.5, [600, 30], 900, [0, 0]),
  focusKey(25.9, [608, 30], 110, [4, 0]),
  focusKey(26.2, [650, 30], 260, [2, 0]),
  focusKey(27.1, [612, -132], 40, [4.5, 0]),
  focusKey(27.6, [846, -130], 200, [4, 0.75]),
  focusKey(29.9, [900, -120], 200, [4, 0.75]),
  focusKey(30.35, [860, 20], 240, [3.4, 0]),
  focusKey(30.9, [1134, -60], 260, [3, 0]),
  focusKey(32.3, [1134, -20], 260, [3, 0]),
  focusKey(33.2, [1134, 80], 420, [2.2, 0]),
  focusKey(34.4, [1250, 60], 300, [3, 0]),
  focusKey(35.4, [1490, 30], 200, [3.4, 0]),
  focusKey(36.4, [1832, 10], 240, [3.2, 0]),
  focusKey(37.5, [1934, 170], 210, [3.2, 0]),
  focusKey(38.3, [1934, 200], 210, [3.2, 0]),
  focusKey(39, [1760, 0], 560, [2.4, 0]),
  focusKey(43.1, [1760, 0], 560, [2.4, 0]),
  focusKey(43.7, [1960, -60], 300, [3.2, 0]),
  focusKey(44.6, [2160, 30], 200, [3.4, 0]),
  focusKey(45.3, [2430, 0], 900, [0, 0]),
  focusKey(50.1, [RUN_LIST_X + 430, 0], 900, [0, 0]),
  focusKey(50.7, [RUN_LIST_X + 742, 30], 60, [3.6, 0]),
  focusKey(51.15, [RUN_LIST_X + 742, 30], 60, [3.6, 0]),
  focusKey(51.7, [RUN_LIST_X + 470, 170], 300, [2, 0]),
  focusKey(52.8, [RUN_LIST_X + 470, 170], 900, [0, 0]),
  focusKey(55.3, [RUN_LIST_X + 470, 170], 900, [0, 0]),
];

const focus = { x: 0, y: 0, radius: 1, blur: 0, orbBlur: 0 };

export function updateFocus() {
  const now = (field: keyof typeof focus) =>
    interpolateKeys(FOCUS_KEYS, field, clock.position);
  focus.x = now('x');
  focus.y = now('y');
  focus.radius = now('radius');
  focus.blur = now('blur') * (viewport.portrait ? 0.7 : 1);
  focus.orbBlur = now('orbBlur') * (viewport.portrait ? 0.5 : 1);
}

export const orbBlur = () => focus.orbBlur;

/** How blurred something on the board is. It grows with the distance from the subject. */
export function blurOf({ x, y, width, height }: Rect) {
  if (focus.blur < 0.05) return 0;
  const aside = Math.max(x - focus.x, 0, focus.x - x - width);
  const above = Math.max(y - focus.y, 0, focus.y - y - height);
  return (
    focus.blur *
    ease(
      focus.radius * 0.35,
      focus.radius * 1.5,
      Math.hypot(aside, 1.5 * above),
    )
  );
}

export const blurAt = ([x, y]: readonly [x: number, y: number]) =>
  blurOf({ x, y, width: 0, height: 0 });
