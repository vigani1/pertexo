import { prepaint } from '../board/board-elements.js';
import { updateConnections } from '../board/connections.js';
import { updateFocus } from '../camera/focus.js';
import { positionCamera } from '../camera/view.js';
import { clock } from '../clock.js';
import { clamp } from '../interpolation.js';
import { orbNow } from './orb.js';
import { renderStory } from './render.js';
import { createWarmFramebuffer, paintOrb, webgl } from './webgl.js';

// While the cover shows, draw each form once out of sight so the graphics card is ready for it.
function warmGraphics(
  moments = [
    1.3, 3.3, 7.7, 11.2, 17.9, 23.2, 25.1, 26.4, 33.4, 37.4, 51.8, 54.9,
  ],
) {
  const sampleTime = moments.shift();
  prepaint.blurDose = clamp(10 - moments.length, 0, 9);
  if (!webgl || sampleTime === undefined) return;
  createWarmFramebuffer();
  const visibleTime = clock.position;
  clock.position = sampleTime;
  updateFocus();
  positionCamera();
  updateConnections();
  paintOrb(orbNow(), true);
  clock.position = visibleTime;
  renderStory();
  setTimeout(warmGraphics, 50, moments);
}

export { warmGraphics };
