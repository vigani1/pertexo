import { viewport } from '../camera/viewport.ts';
import type { ScreenPoint } from '../geometry.ts';

const BAR_HEIGHT = 76;

/**
 * Up close at the start and the end: it hangs just below the bar, and its lower
 * part sinks into the dark behind the words.
 */
export const coverRadius = () =>
  viewport.portrait
    ? Math.min(viewport.width * 0.46, viewport.height * 0.27)
    : Math.min(viewport.height * 0.46, viewport.width * 0.36);

export const coverPoint = (): ScreenPoint => [
  viewport.width * 0.5,
  BAR_HEIGHT + coverRadius() * 1.04,
  1,
];
