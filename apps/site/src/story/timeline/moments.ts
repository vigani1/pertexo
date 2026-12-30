/**
 * When things happen, in story seconds.
 *
 * A moment that more than one part of the story keeps to has its name here: the
 * picture, the orb, the camera, the sound and the captions all read it. Times
 * only one part uses stay with that part.
 */
export const STORY_END = 55.3;

export const AT = {
  /** The orb touches down and light brings the steps up. */
  lightsUp: 1.05,

  requestSent: 6.22,
  /** Email customer moves aside for the step the assistant adds. */
  roomMade: 6.6,
  draftPlaced: 7.6,
  draftApplied: 8.95,

  publishPressed: 11.05,
  published: 11.45,

  triggerPlaced: 13.86,
  orderSettled: 14.95,

  firstTryFailed: 17.15,
  retryScheduled: 17.65,
  retryStarted: 18.5,
  secondTryLanded: 18.7,

  /** The orb hits its head, and the server goes with it. */
  crashed: 21.4,
  powerLost: 21.44,
  /** It drops, and bounces twice. */
  fell: 21.86,
  bounced: 22.34,
  settled: 22.62,
  powerBack: 24.4,
  torchLit: 24.42,
  placeFound: 25.84,

  approved: 29.95,

  forEachPlaced: 32.18,
  /** One orb becomes two hundred, and one again. */
  split: 32.45,
  rejoined: 34.8,

  toolCalled: 37.5,
  toolAnswered: 37.86,
  letterStarted: 39.1,

  runOpened: 45.1,
  runListOpened: 48.2,
  doubted: 50.4,
  /** The board gives way to the closing words. */
  ending: 52.8,
} as const;

/** How fast it plays by itself: slower where a line needs room, quicker where nothing is being said. */
export const PLAYBACK_PACING: readonly {
  readonly from: number;
  readonly to: number;
  readonly speed: number;
}[] = [
  { from: 3.3, to: 4.8, speed: 1.15 },
  { from: 13.94, to: 15, speed: 0.282 },
  { from: 17.34, to: 18.7, speed: 0.8 },
  { from: 22.5, to: 24.65, speed: 0.735 },
  { from: 26.65, to: 27.19, speed: 0.56 },
  { from: 27.19, to: 29.9, speed: 0.59 },
  { from: 29.95, to: 30.66, speed: 0.285 },
  { from: 43.5, to: 44.9, speed: 1.2 },
  { from: 52.95, to: STORY_END, speed: 0.67 },
];

/** How long it takes to play from one moment to another, in real seconds. */
export const playingTime = (from: number, to: number) =>
  PLAYBACK_PACING.reduce((total, pace) => {
    const overlap = Math.min(to, pace.to) - Math.max(from, pace.from);
    return total + Math.max(0, overlap) * (1 / pace.speed - 1);
  }, to - from);
