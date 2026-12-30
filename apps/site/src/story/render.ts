import { voice } from './audio/voice.ts';
import { renderBoard } from './board/board.ts';
import { renderWires } from './board/wires.ts';
import { updateFocus } from './camera/focus.ts';
import { camera, positionCamera } from './camera/view.ts';
import { measureViewport } from './camera/viewport.ts';
import { find, stage } from './elements.ts';
import { px } from './geometry.ts';
import { animateCoverOrb } from './orb/cover.ts';
import { type Orb, orbNow } from './orb/orb.ts';
import { painter } from './orb/painter.ts';
import { renderCaptions } from './playback/captions.ts';
import { updateWires } from './workflow/wires.ts';

/** The page's own simple orb is this large. */
const PLAIN_RADIUS = 40;

const cloth = find('#cloth', HTMLElement, stage);
const plainOrb = find('#plain', HTMLElement, stage);

/** The weave behind the board drifts as the camera moves. */
function moveCloth() {
  const drift = (distance: number, thread: number) =>
    px(-(distance * camera.zoom * 0.35) % thread);
  cloth.style.transform = `translate(${drift(camera.x, 22)},${drift(camera.y, 44)})`;
}

/** The orb swells and glows with its voice. */
function speakThrough(orb: Orb) {
  orb.r *= 1 + voice.level * 0.07;
  orb.energy = 1 + voice.level * 5;
  orb.glow *= 1 + voice.level * 0.8;
}

function renderPlainOrb({ x, y, r, colors }: Orb) {
  const channels = colors[0].map((channel) => String(channel * 255));
  plainOrb.style.transform = `translate(${px(x)},${px(y)}) scale(${String(r / PLAIN_RADIUS)})`;
  plainOrb.style.color = `rgb(${channels.join()})`;
}

/** Draws the story as it is at `clock.position`. */
export function renderStory() {
  measureViewport(stage);
  updateFocus();
  positionCamera();
  const orb = orbNow();
  renderBoard();
  updateWires();
  moveCloth();
  speakThrough(orb);
  animateCoverOrb(orb);
  if (painter) painter.paint(orb);
  else {
    renderWires();
    renderPlainOrb(orb);
  }
  renderCaptions();
}
