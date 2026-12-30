import { soundState } from '../audio/sound.js';
import { renderBoard } from '../board/board.js';
import { updateConnections } from '../board/connections.js';
import { updateFocus } from '../camera/focus.js';
import { camera, positionCamera } from '../camera/view.js';
import { measureStage } from '../camera/viewport.js';
import { renderCaptions } from '../captions.js';
import { byId } from '../elements.js';
import { animateCoverOrb } from './cover.js';
import { orbNow } from './orb.js';
import { paintOrb, webgl } from './webgl.js';

function renderStory() {
  measureStage();
  updateFocus();
  positionCamera();
  const orb = orbNow();
  renderBoard();
  updateConnections();
  byId('cloth').style.transform =
    `translate(${-(camera.view.x * camera.view.z * 0.35) % 22}px,${-(camera.view.y * camera.view.z * 0.35) % 44}px)`;
  orb.r *= 1 + soundState.level * 0.07;
  orb.energy = 1 + soundState.level * 5;
  orb.glow *= 1 + soundState.level * 0.8;
  animateCoverOrb(orb);
  if (webgl) paintOrb(orb);
  else {
    byId('plain').style.transform =
      `translate(${orb.x}px,${orb.y}px) scale(${orb.r / 40})`;
    byId('plain').style.color = `rgb(${orb.c[0].map((v) => v * 255)})`;
  }
  renderCaptions();
}

export { renderStory };
