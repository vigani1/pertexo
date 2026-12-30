import { blurRehearsal } from '../board/board-part.ts';
import { updateFocus } from '../camera/focus.ts';
import { positionCamera } from '../camera/view.ts';
import { clamp } from '../interpolation.ts';
import { renderStory } from '../render.ts';
import { clock } from '../timeline/clock.ts';
import { updateWires } from '../workflow/wires.ts';
import { orbNow } from './orb.ts';
import { painter } from './painter.ts';

/** Moments that together show every form and every light. */
const REHEARSED = [
  1.3, 3.3, 7.7, 11.2, 17.9, 23.2, 25.1, 26.4, 33.4, 37.4, 51.8, 54.9,
];
const PAUSE = 50;

/** While the cover shows, draws each form once out of sight, so the graphics card is ready for it. */
export function warmGraphics(turn = 0) {
  const left = REHEARSED.length - turn - 1;
  blurRehearsal.step = clamp(10 - left, 0, 9);
  const moment = REHEARSED[turn];
  if (!painter || moment === undefined) return;
  const { position } = clock;
  clock.position = moment;
  updateFocus();
  positionCamera();
  updateWires();
  painter.rehearse(orbNow());
  clock.position = position;
  renderStory();
  setTimeout(warmGraphics, PAUSE, turn + 1);
}
