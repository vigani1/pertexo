import { stage } from './elements.ts';
import { warmGraphics } from './orb/warm.ts';
import { connectControls } from './playback/controls.ts';
import { followStageSize, wakeStory } from './playback/playback.ts';
import { scrolledTime } from './playback/scroll.ts';
import { setSound } from './playback/sound-switch.ts';
import { renderStory } from './render.ts';
import { clock } from './timeline/clock.ts';
import { reducedMotion } from './visitor.ts';

// A refresh starts the story over.
history.scrollRestoration = 'manual';
connectControls();
followStageSize();
clock.position = reducedMotion ? 0 : scrolledTime();
setSound(false);
renderStory();
stage.classList.remove('undrawn');
wakeStory();
setTimeout(warmGraphics, 60);
