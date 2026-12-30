import { clamp, ease, mix } from '../interpolation.ts';
import { type Changes, clock, latestChange, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';

export type Color = readonly [red: number, green: number, blue: number];

const channel = (code: string, place: number) =>
  Number.parseInt(code.slice(place, place + 2), 16) / 255;
const color = (code: string): Color => [
  channel(code, 1),
  channel(code, 3),
  channel(code, 5),
];

/**
 * The app's own colours for its Core. It has none for a call that may or may not
 * have gone through, so that one takes the app's warning colour.
 */
const PALETTES = {
  live: { colors: ['#00e5ff', '#c3f5ff', '#d0bcff'].map(color), shine: 1.15 },
  failed: { colors: ['#ff7a70', '#ffb4ab', '#d0bcff'].map(color), shine: 1.55 },
  waiting: {
    colors: ['#b9a2ff', '#c3f5ff', '#d0bcff'].map(color),
    shine: 1.35,
  },
  done: { colors: ['#b2bcbf', '#c3f5ff', '#00e5ff'].map(color), shine: 1.35 },
  unsure: { colors: ['#f3c677', '#ffe6b8', '#d0bcff'].map(color), shine: 1.5 },
} as const;

/** The shapes the Core takes, by their numbers in orb.vert. */
export const FORM = { ball: 0, waiting: 1, attempts: 2, unsure: 5 } as const;
type Form = (typeof FORM)[keyof typeof FORM];

/** Each change takes until `settled`. */
const FORM_CHANGES: Changes<{
  readonly form: Form;
  readonly settled: number;
}> = [
  { at: 0, form: FORM.ball, settled: 0 },
  { at: 17.25, form: FORM.attempts, settled: 17.65 },
  { at: 19.35, form: FORM.ball, settled: 19.7 },
  { at: 26.75, form: FORM.waiting, settled: 27.3 },
  { at: 30.15, form: FORM.ball, settled: 30.5 },
  { at: AT.doubted, form: FORM.unsure, settled: 51.1 },
  { at: 52.85, form: FORM.ball, settled: 53.5 },
];

const PALETTE_CHANGES: Changes<{
  readonly palette: keyof typeof PALETTES;
  readonly settled: number;
}> = [
  { at: 0, palette: 'live', settled: 0 },
  { at: AT.firstTryFailed, palette: 'failed', settled: 17.3 },
  { at: 18.45, palette: 'live', settled: AT.secondTryLanded },
  { at: 26.8, palette: 'waiting', settled: 27.3 },
  { at: 30.15, palette: 'live', settled: 30.5 },
  { at: 45.4, palette: 'done', settled: 46 },
  { at: 48.1, palette: 'live', settled: 48.7 },
  { at: 50.3, palette: 'unsure', settled: 50.9 },
  { at: AT.ending, palette: 'live', settled: 53.5 },
];

/** How much of the ring around it is filled: one try used up, then two. */
const attemptsUsed = () =>
  clock.position < AT.retryStarted
    ? 0.333 * rise(17.25, 17.6)
    : mix(0.333, 0.667, rise(AT.retryStarted, 19.2));

export function formNow() {
  const { now, before } = latestChange(FORM_CHANGES);
  const share =
    now === before
      ? 1
      : clamp((clock.position - now.at) / (now.settled - now.at));
  const form = { from: before.form, to: now.form, share, detail: 1, apart: 0 };
  if (now.form === FORM.unsure || before.form === FORM.unsure) {
    const isParting = now.form === FORM.unsure;
    form.detail = isParting ? 1.15 * Math.min(1, share * 1.2) : 1.15;
    form.apart =
      form.detail * (isParting ? ease(0, 1, share) : 1 - ease(0, 1, share));
  } else if (now.form === FORM.attempts || before.form === FORM.attempts)
    form.detail = attemptsUsed();
  return form;
}

export type OrbForm = ReturnType<typeof formNow>;

export function paletteNow() {
  const { now, before } = latestChange(PALETTE_CHANGES);
  const share = now === before ? 1 : ease(now.at, now.settled, clock.position);
  const was = PALETTES[before.palette];
  const is = PALETTES[now.palette];
  const blend = (index: number): Color => {
    const [red, green, blue] = was.colors[index] ?? [0, 0, 0];
    const to = is.colors[index] ?? [0, 0, 0];
    return [
      mix(red, to[0], share),
      mix(green, to[1], share),
      mix(blue, to[2], share),
    ];
  };
  return {
    colors: [blend(0), blend(1), blend(2)] as const,
    shine: mix(was.shine, is.shine, share),
    /** A failed step leaves its beads loose. */
    loose:
      mix(
        Number(before.palette === 'failed'),
        Number(now.palette === 'failed'),
        share,
      ) * 0.8,
  };
}
