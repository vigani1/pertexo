import { orbBlur } from '../camera/focus.ts';
import { camera } from '../camera/view.ts';
import { type Point, TAU, type Vector4 } from '../geometry.ts';
import { clamp, mix } from '../interpolation.ts';
import { clock, isBetween, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { pointer, reducedMotion } from '../visitor.ts';
import { burstNow, squashNow, torchNow, waveNow } from './lighting.ts';
import { type Color, formNow, type OrbForm, paletteNow } from './look.ts';
import { sampleOrbPath } from './orb-path.ts';

/** Everything the painter needs to draw the orb and its light at one moment. */
export interface Orb {
  x: number;
  y: number;
  r: number;
  readonly form: OrbForm;
  readonly colors: readonly [Color, Color, Color];
  readonly shine: number;
  loose: number;
  /** How awake it is, from 0 to 1. */
  light: number;
  glow: number;
  energy: number;
  roll: number;
  readonly haze: number;
  readonly dust: number;
  /** How far the sun has gone round while it sleeps. */
  readonly sun: number;
  /** Seconds since it became two hundred, or 0. */
  readonly split: number;
  /** The stars it sees: how clearly, how far round, how far gone, and their tilt. */
  daze: Vector4;
  squash: Point;
  /** Places on the screen, each with a size and a strength. */
  beam: Vector4;
  hole: Vector4;
  shade: Vector4;
  burst: Vector4;
  touch: Vector4;
  /** On the board, with how far it has come and its strength. */
  wave: Vector4;
}

const NOWHERE: Vector4 = [0, 0, 0, 0];

/** Out when the server goes, then a flicker, then awake. */
function lightNow() {
  const { position } = clock;
  if (position < AT.crashed) return 1;
  if (position < AT.powerBack)
    return (
      1 -
      (pulse(AT.powerLost, 21.48, 21.52, 21.56) * 0.7 + rise(21.6, 21.76)) *
        0.86
    );
  const flicker = 0.25 * Math.sin(position * 90) * (1 - rise(24.5, 24.7));
  const awake =
    rise(AT.powerBack, 24.54) * (0.45 + flicker + 0.3 * rise(24.55, 24.8));
  return position < 25.8
    ? Math.max(0.14, awake)
    : mix(awake, 1, rise(25.8, 26));
}

/** It breathes while it hangs over the words. */
function breathe(orb: Orb) {
  if (clock.position < 0.4 || clock.position > 54.6)
    orb.r *= 1 + 0.012 * Math.sin(clock.elapsed * 1.1);
}

/** It strains against a step that won't answer, and shakes when that fails. */
function strain(orb: Orb) {
  if (reducedMotion) return;
  const since = clock.position - AT.firstTryFailed;
  if (since > 0 && since < 0.5)
    orb.x += Math.sin(since * 42) * (1 - since * 2) * 3 * camera.zoom;
  orb.x +=
    Math.sin(clock.elapsed * 46) *
    1.1 *
    pulse(16.2, 16.6, 17.1, AT.firstTryFailed) *
    camera.zoom;
}

/** It sees stars from the bump until it wakes. */
function stagger(orb: Orb) {
  const isDazed = clock.position >= AT.crashed && clock.position <= 24.9;
  const dazed = isDazed ? rise(21.43, 21.8) : 0;
  orb.daze = [
    dazed,
    clock.elapsed * 3.3,
    clamp((clock.position - 24.5) / 0.34),
    0.17 + 0.13 * Math.sin(clock.elapsed * 2.3),
  ];
  if (dazed > 0 && !reducedMotion)
    orb.x +=
      Math.sin(clock.elapsed * 5.2) * 0.06 * orb.r * (1 - rise(24.3, 24.5));
}

/** It dozes: a slow breath and a little less light, while the sun goes round. */
function doze(orb: Orb) {
  const asleep = pulse(27.95, 28.4, 29.86, 29.98);
  if (asleep === 0 || reducedMotion) return;
  const breath = Math.sin(clock.elapsed * 2.1);
  orb.r *= 1 + 0.03 * breath * asleep;
  orb.y += (5 + 2 * breath) * asleep * camera.zoom;
  orb.light *= 1 - 0.3 * asleep;
  orb.roll += 0.55 * asleep;
}

/** It breathes in, and is two hundred. */
function divide(orb: Orb) {
  if (clock.position <= AT.split) orb.r *= 1 + 0.28 * rise(32.2, AT.split);
  if (orb.split === 0) return;
  const back = rise(34.2, 34.78);
  orb.r *= Math.max(
    1.28 * (1 - rise(AT.split, AT.split + 0.1)),
    back * (1 + 0.22 * Math.sin(back * Math.PI)),
  );
  orb.glow *= Math.max(1 - rise(AT.split, AT.split + 0.2), back);
}

function castShade(orb: Orb) {
  const isUpClose = clock.position < 1 || clock.position > 53.2;
  orb.shade = [
    orb.x + orb.r * (0.55 + 1.1 * Math.sin(orb.sun)),
    orb.y + orb.r * 1.05,
    orb.r * 2,
    isUpClose || (orb.split > 0 && orb.r < 8) ? 0 : 0.6,
  ];
}

/** Up close it follows the pointer a little. */
function lean(orb: Orb) {
  if (clock.position >= 1 && clock.position <= 53.8) return;
  orb.x += pointer.smoothed[0] * 10;
  orb.y -= pointer.smoothed[1] * 6;
}

/** The orb at this moment of the story. */
export function orbNow(): Orb {
  const orb: Orb = {
    ...sampleOrbPath(),
    ...paletteNow(),
    form: formNow(),
    light: lightNow(),
    glow: 0,
    energy: 1,
    roll: -7.1 * rise(21.65, 22.9),
    haze: clamp(orbBlur()),
    dust:
      (1 - pulse(21.6, 21.8, 25.8, 26.2) * 0.85) * clamp(clock.position / 0.6),
    sun: TAU * 3 * rise(28.05, 29.65),
    split: isBetween(AT.split, AT.rejoined) ? clock.position - AT.split : 0,
    daze: NOWHERE,
    squash: reducedMotion ? [0, 0] : squashNow(),
    beam: NOWHERE,
    hole: NOWHERE,
    shade: NOWHERE,
    burst: burstNow(),
    touch: NOWHERE,
    wave: waveNow(),
  };
  const isUpClose = clock.position < 0.5 || clock.position > 53.8;
  orb.glow = (isUpClose ? 0.17 : 0.24) * orb.light;
  breathe(orb);
  strain(orb);
  stagger(orb);
  doze(orb);
  divide(orb);
  Object.assign(orb, torchNow(orb.x, orb.y));
  castShade(orb);
  lean(orb);
  return orb;
}
