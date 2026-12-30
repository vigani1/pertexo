import { installRail } from './captions.js';
import { clock, reducedMotion, scrollPositionTime } from './clock.js';
import { installControls } from './controls.js';
import { renderStory } from './orb/render.js';
import { warmGraphics } from './orb/warm.js';
import { initializeGraphics } from './orb/webgl.js';
import {
  observeStage,
  setSoundEnabled,
  takeScrollControl,
  wakeStory,
} from './playback.js';

installRail(takeScrollControl);
installControls();
observeStage();
initializeGraphics();
clock.position = reducedMotion ? 0 : scrollPositionTime();
setSoundEnabled(false);
renderStory();
wakeStory();
setTimeout(warmGraphics, 60);
