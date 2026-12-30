import { byId } from './elements.js';
import { clamp, ease } from './interpolation.js';

// The whole demo is a function of one clock, t, and the page's scroll position is that clock.
const STORY_END = 55.3;
const clock = { position: 0, elapsed: 2, rate: 0 };
const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pointer = { target: [0, 0], smoothed: [0, 0], present: false };
// how fast it plays by itself: slower where a line needs room, quicker where nothing is being said (from, to, speed)
const PLAYBACK_PACING = [
    { from: 3.3, to: 4.8, speed: 1.15 },
    { from: 13.94, to: 15, speed: 0.282 },
    { from: 17.34, to: 18.7, speed: 0.8 },
    { from: 22.5, to: 24.65, speed: 0.735 },
    { from: 26.65, to: 27.19, speed: 0.56 },
    { from: 27.19, to: 29.9, speed: 0.59 },
    { from: 29.95, to: 30.66, speed: 0.285 },
    { from: 43.5, to: 44.9, speed: 1.2 },
    { from: 52.95, to: 55.3, speed: 0.67 },
  ],
  playbackSpeed = () =>
    PLAYBACK_PACING.reduce(
      (speed, window) =>
        speed +
        (window.speed - 1) *
          pulse(
            window.from - 0.06,
            window.from + 0.06,
            window.to - 0.06,
            window.to + 0.06,
          ),
      1,
    );
const storyEase = (a, b) => ease(a, b, clock.position),
  pulse = (a, b, c, d) => storyEase(a, b) * (1 - storyEase(c, d));
const REDUCED_MOTION_STILLS = [
  4.4,
  8.4,
  11.9,
  15.6,
  18.8,
  21.75,
  22.9,
  26,
  29.7,
  30.12,
  33.2,
  40.05,
  42.5,
  47.6,
  52,
  STORY_END,
];
const scrollRange = () => Math.max(1, byId('track').offsetHeight - innerHeight),
  scrollPositionTime = () =>
    scrollY > scrollRange() - 2
      ? STORY_END
      : clamp(scrollY / scrollRange()) * STORY_END;

export {
  REDUCED_MOTION_STILLS,
  STORY_END,
  clock,
  playbackSpeed,
  pointer,
  pulse,
  reducedMotion,
  scrollPositionTime,
  scrollRange,
  storyEase,
};
