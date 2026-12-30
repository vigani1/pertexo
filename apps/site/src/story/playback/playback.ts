import { resumeSound, soundIsMuted, suspendSound } from '../audio/mixer.ts';
import {
  advanceNarration,
  resetNarration,
  speakGreeting,
} from '../audio/narration.ts';
import { updateScore } from '../audio/score.ts';
import { followVoice } from '../audio/voice.ts';
import { measureViewport, viewport } from '../camera/viewport.ts';
import { stage } from '../elements.ts';
import { clamp, mixPoint } from '../interpolation.ts';
import { renderStory } from '../render.ts';
import { clock, pulse } from '../timeline/clock.ts';
import { PLAYBACK_PACING, STORY_END } from '../timeline/moments.ts';
import { type Chapter, LINES } from '../timeline/script.ts';
import { pointer, reducedMotion } from '../visitor.ts';
import { scrolledTime, scrollToTime } from './scroll.ts';
import { openSound, setSound } from './sound-switch.ts';

const LONGEST_FRAME = 0.05;
const SLOW_FRAME = 0.026;
/** After this many slow frames it draws less. */
const PATIENCE = 45;
/** It says hello before it sets off, in milliseconds. */
const GREETING_PAUSE = 1200;
/** Someone who has stopped scrolling for this long is offered to go on, in seconds. */
const REST_BEFORE_OFFER = 0.6;
/** Resuming goes back to just before the line, so that it is said again. */
const LEAD_IN = 0.03;
/** The scroll position is in whole pixels, so it lands about this near. */
const CLOSE_ENOUGH = 0.02;

interface Playback {
  isPlaying: boolean;
  playhead: number;
  /** Where it glides to first, to go on from there. */
  goesOnFrom: number | undefined;
  /** The visitor took over since they last pressed play. */
  isTakenOver: boolean;
  hasPlayed: boolean;
  /** How long the picture has stood still, in seconds. */
  rest: number;
}

const playback: Playback = {
  isPlaying: false,
  playhead: 0,
  goesOnFrom: undefined,
  isTakenOver: false,
  hasPlayed: false,
  rest: 0,
};
const frames = { request: 0, lastTime: 0, slow: 0 };

const isTakenOver = () => playback.isTakenOver;

const playbackSpeed = () =>
  PLAYBACK_PACING.reduce(
    (total, { from, to, speed }) =>
      total +
      (speed - 1) * pulse(from - 0.06, from + 0.06, to - 0.06, to + 0.06),
    1,
  );

function adaptQuality(gap: number) {
  if (Math.abs(clock.rate) <= 0.05) return;
  frames.slow = clamp(frames.slow + (gap > SLOW_FRAME ? 1 : -0.5), 0, PATIENCE);
  if (frames.slow < PATIENCE || viewport.quality <= 0.4) return;
  viewport.quality *= 0.6;
  frames.slow = 0;
}

function advancePlayhead(duration: number) {
  if (!playback.isPlaying) return;
  playback.playhead = Math.min(
    STORY_END,
    playback.playhead + duration * playbackSpeed(),
  );
  scrollToTime(playback.playhead);
  playback.isPlaying = playback.playhead < STORY_END;
}

/** The story follows the scroll position with a little weight. */
function advanceClock(goal: number, duration: number, isPlaying: boolean) {
  const from = clock.position;
  const lag = goal - from;
  const furthest = (6 + Math.abs(lag) * 0.7) * duration;
  clock.position += isPlaying
    ? lag
    : clamp(lag * (1 - Math.exp(-duration * 7)), -furthest, furthest);
  if (Math.abs(goal - clock.position) < 0.0015) clock.position = goal;
  clock.rate = duration > 0 ? (clock.position - from) / duration : 0;
  clock.elapsed += duration;
}

/** Without motion the story is a series of pictures, one for each line. */
function showStill(goal: number) {
  clock.position = LINES.findLast(({ from }) => goal >= from)?.still ?? 0;
  clock.rate = 0;
}

/** Plays on once it has reached the place to go on from. */
function goOn() {
  const { goesOnFrom } = playback;
  if (goesOnFrom === undefined) return;
  const isThere = Math.abs(clock.position - goesOnFrom) < CLOSE_ENOUGH;
  if (isThere || reducedMotion) setOff();
}

/** Offers to go on, unless it is going on already. */
function updateRest(duration: number) {
  const isStill =
    !playback.isPlaying &&
    playback.goesOnFrom === undefined &&
    (reducedMotion || Math.abs(clock.rate) < 0.02);
  playback.rest = isStill ? playback.rest + duration : 0;
  stage.classList.toggle(
    'resting',
    isStill && (reducedMotion || playback.rest > REST_BEFORE_OFFER),
  );
}

function advanceFrame(milliseconds: number) {
  frames.request = 0;
  const time = milliseconds / 1000;
  const gap = time - frames.lastTime;
  const duration = clamp(gap, 0, LONGEST_FRAME);
  frames.lastTime = time;
  measureViewport(stage);
  adaptQuality(gap);

  advancePlayhead(duration);
  const { isPlaying } = playback;
  const from = clock.position;
  const goal = isPlaying ? playback.playhead : scrolledTime();
  if (reducedMotion) showStill(goal);
  else advanceClock(goal, duration, isPlaying);
  goOn();
  updateRest(duration);
  pointer.smoothed = mixPoint(
    pointer.smoothed,
    reducedMotion ? [0, 0] : pointer.target,
    1 - Math.exp(-duration * 5),
  );
  followVoice(duration);
  advanceNarration(from);
  renderStory();
  updateScore();

  const isSettling = Math.abs(goal - clock.position) > 0.001;
  const isAlive = !reducedMotion && stage.getBoundingClientRect().bottom > 0;
  if (playback.isPlaying || isSettling || isAlive) wakeStory();
}

/** Draws the next frame, and the ones after it for as long as something moves. */
export function wakeStory() {
  if (frames.request !== 0 || document.hidden) return;
  frames.request = requestAnimationFrame(advanceFrame);
  const now = performance.now() / 1000;
  if (now - frames.lastTime > 0.3) frames.lastTime = now;
}

function rewind() {
  scrollTo(0, 0);
  clock.position = 0;
  resetNarration();
}

function setOff() {
  playback.goesOnFrom = undefined;
  if (isTakenOver()) return;
  playback.playhead = scrolledTime();
  playback.isPlaying = true;
  wakeStory();
}

function rememberPlaying() {
  playback.hasPlayed = true;
  stage.classList.add('played');
}

async function turnSoundOn() {
  setSound(true);
  stage.classList.add('fetching');
  await openSound();
  stage.classList.remove('fetching');
}

/** Plays from the start, with a greeting. */
export async function startPlayback() {
  playback.isTakenOver = false;
  await turnSoundOn();
  if (soundIsMuted() || isTakenOver()) return;
  rememberPlaying();
  stage.classList.add('greeting');
  speakGreeting();
  setTimeout(setOff, GREETING_PAUSE);
}

/** Goes on from where the visitor is. Someone who turned the sound off keeps it off. */
export async function resumePlayback() {
  playback.isTakenOver = false;
  if (!playback.hasPlayed || !soundIsMuted()) await turnSoundOn();
  if (isTakenOver()) return;
  rememberPlaying();
  const line = LINES.find(
    ({ from, to }) => clock.position >= from && clock.position < to,
  );
  glideTo(line ? line.from - LEAD_IN : clock.position);
}

function glideTo(time: number) {
  playback.goesOnFrom = time;
  scrollToTime(time);
  wakeStory();
}

/** Plays on from the chapter if it was playing, and shows it if it wasn't. */
export function openChapter({ from, opensAt }: Chapter) {
  if (playback.isPlaying) {
    playback.isPlaying = false;
    glideTo(from);
    return;
  }
  takeOver();
  scrollToTime(opensAt, 'smooth');
}

/** The visitor scrolls: from here on the story follows them. */
export function takeOver() {
  playback.isTakenOver = true;
  playback.goesOnFrom = undefined;
  playback.isPlaying = false;
  stage.classList.remove('greeting');
  wakeStory();
}

export function returnToCover() {
  takeOver();
  rewind();
}

/** A hidden page neither draws nor sounds. */
export function followPageVisibility() {
  if (document.hidden) {
    playback.isPlaying = false;
    void suspendSound();
    cancelAnimationFrame(frames.request);
    frames.request = 0;
    return;
  }
  if (!soundIsMuted()) void resumeSound();
  wakeStory();
}

/** Draws at once when the stage changes size, so nothing is stretched. */
export function followStageSize() {
  new ResizeObserver(() => {
    if (frames.request === 0) renderStory();
    wakeStory();
  }).observe(stage);
}
