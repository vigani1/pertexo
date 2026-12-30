import {
  advanceNarration,
  resetNarration,
  speakOpening,
} from './audio/narration.js';
import {
  soundIsRunning,
  soundState,
  stopVoice,
  updateScore,
  voiceLevel,
  wakeSound,
} from './audio/sound.js';
import { measureStage, viewport } from './camera/viewport.js';
import {
  REDUCED_MOTION_STILLS,
  STORY_END,
  clock,
  playbackSpeed,
  pointer,
  reducedMotion,
  scrollPositionTime,
  scrollRange,
} from './clock.js';
import { byId, stage } from './elements.js';
import { clamp, mix, mixVector } from './interpolation.js';
import lines from './lines.json';
import { renderStory } from './orb/render.js';

let taken = false;
let playing = false,
  playhead = 0,
  lastFrameTime = 0,
  frameRequest = 0,
  keepAwakeUntil = 0;
let slowFrames = 0;
function advanceFrame(ts) {
  frameRequest = 0;
  ts /= 1000;
  const gap = ts - lastFrameTime,
    dt = clamp(gap, 0, 0.05);
  lastFrameTime = ts;
  measureStage();
  if (Math.abs(clock.rate) > 0.05) {
    slowFrames = clamp(slowFrames + (gap > 0.026 ? 1 : -0.5), 0, 45);
    if (slowFrames >= 45 && viewport.quality > 0.4) {
      viewport.quality *= 0.6;
      slowFrames = 0;
    }
  }
  if (playing) {
    playhead = Math.min(STORY_END, playhead + dt * playbackSpeed());
    scrollTo(0, (playhead / STORY_END) * scrollRange());
    if (playhead >= STORY_END) playing = false;
  }
  const goal = playing ? playhead : scrollPositionTime(),
    from = clock.position,
    lag = goal - clock.position;
  if (reducedMotion) {
    let i = -1;
    lines.forEach((s, j) => {
      if (goal >= s.from) i = j;
    });
    clock.position = i < 0 ? 0 : REDUCED_MOTION_STILLS[i];
    clock.rate = 0;
  } else {
    const cap = (6 + Math.abs(lag) * 0.7) * dt;
    clock.position += playing
      ? lag
      : clamp(lag * (1 - Math.exp(-dt * 7)), -cap, cap);
    if (Math.abs(goal - clock.position) < 0.0015) clock.position = goal;
    clock.rate = dt ? (clock.position - from) / dt : 0;
    clock.elapsed += dt;
  }
  pointer.smoothed = mixVector(
    pointer.smoothed,
    reducedMotion ? [0, 0] : pointer.target,
    1 - Math.exp(-dt * 5),
  );
  soundState.level = mix(
    soundState.level,
    soundState.source && soundIsRunning() && !soundState.muted
      ? voiceLevel()
      : 0,
    1 - Math.exp(-dt * 18),
  );
  advanceNarration(from);
  renderStory();
  updateScore();
  if (
    playing ||
    (!reducedMotion &&
      (Math.abs(goal - clock.position) > 0.001 || ts < keepAwakeUntil))
  )
    wakeStory();
}
function wakeStory() {
  keepAwakeUntil = performance.now() / 1000 + 30;
  if (!frameRequest && !document.hidden) {
    frameRequest = requestAnimationFrame(advanceFrame);
    if (performance.now() / 1000 - lastFrameTime > 0.3)
      lastFrameTime = performance.now() / 1000;
  }
}
function setSoundEnabled(on) {
  soundState.muted = !on;
  if (on) wakeSound();
  byId('audio').classList.toggle('on', on);
  byId('audio').setAttribute('aria-pressed', on);
  byId('audio').setAttribute(
    'aria-label',
    on ? 'Turn the sound off' : 'Turn the sound on',
  );
  if (soundState.context)
    soundState.output.gain.setTargetAtTime(
      on ? 1 : 0,
      soundState.context.currentTime,
      0.03,
    );
  if (!on) stopVoice();
  wakeStory();
}
async function startPlayback() {
  taken = false;
  setSoundEnabled(true);
  stage.classList.add('fetching');
  await wakeSound();
  await soundState.ready;
  stage.classList.remove('fetching');
  if (soundState.muted || taken) return;
  if (clock.position > STORY_END - 1) {
    scrollTo(0, 0);
    clock.position = 0;
    resetNarration();
  }
  if (clock.position < 0.5) {
    stage.classList.add('greeting');
    speakOpening();
  }
  playhead = clock.position;
  const go = () => {
    playing = true;
    wakeStory();
  };
  if (clock.position < 0.5)
    setTimeout(() => {
      if (!taken) go();
    }, 1200);
  else go();
}
const takeScrollControl = () => {
  taken = true;
  playing = false;
  stage.classList.remove('greeting');
  wakeStory();
};
function onPageVisibilityChange() {
  if (document.hidden) {
    playing = false;
    soundState.context?.suspend();
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  } else {
    if (!soundState.muted) soundState.context?.resume();
    wakeStory();
  }
}
function returnToCover() {
  takeScrollControl();
  scrollTo(0, 0);
  clock.position = 0;
  resetNarration();
  wakeStory();
}
function observeStage() {
  new ResizeObserver(() => {
    if (!frameRequest) renderStory();
    wakeStory();
  }).observe(stage);
}

export {
  observeStage,
  onPageVisibilityChange,
  returnToCover,
  setSoundEnabled,
  startPlayback,
  takeScrollControl,
  wakeStory,
};
