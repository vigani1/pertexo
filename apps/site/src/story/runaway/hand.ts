import { viewport } from '../camera/viewport.ts';
import { type Point, rotate, short, shortAt } from '../geometry.ts';
import { clamp, ease, mix } from '../interpolation.ts';
import { clock, isBetween, pulse, rise } from '../timeline/clock.ts';
import { AGENT_ORB } from '../workflow/placements.ts';
import { Drawing, setOpacity } from './drawing.ts';
import { RUNAWAY, TOY_FIRED } from './moments.ts';
import { escapeRoute, messagePlace, spring } from './route.ts';

export const gun = new Drawing('gun');
export const arm = new Drawing('arm');
const hand = gun.shape('.turn');
const toy = gun.shape('.toy');
const triggerFinger = gun.shape('.pull');
const flash = gun.shape('.flash');
const sleeves = arm.shapes('path');

/** How far the barrel is above the grip, and how far ahead its mouth is. */
const BARREL_Y = -33;
const MUZZLE_X = -112;

const handSize = () => (viewport.portrait ? 0.92 : 1.22);

/** Turns a place on the drawing of the gun to where it is on the board. */
function turned(angle: number, x: number, y: number) {
  const size = handSize();
  return rotate(angle, x * size, y * size * -escapeRoute().direction);
}

/** The angle at which the barrel, not the grip, points at the message. */
export function aimAtMessage() {
  const route = escapeRoute();
  const [x, y] = messagePlace(route);
  const [gunX, gunY] = route.gun;
  const angleFrom = ([offsetX, offsetY]: Point) =>
    Math.atan2(y - gunY - offsetY, x - gunX - offsetX) - Math.PI;
  let aim = angleFrom([0, 0]);
  for (let round = 0; round < 3; round++)
    aim = angleFrom(turned(aim, 0, BARREL_Y));
  return aim;
}

export function muzzle(aim: number): Point {
  const [gunX, gunY] = escapeRoute().gun;
  const [x, y] = turned(aim, MUZZLE_X, BARREL_Y);
  return [gunX + x, gunY + y];
}

function recoil() {
  const since = clock.position - TOY_FIRED;
  return since > 0
    ? Math.exp(-since * 8.5) * Math.sin((Math.min(1, since * 28) * Math.PI) / 2)
    : 0;
}

/** A rubber arm from behind the orb to the wrist. */
function bendArm(wrist: Point, tilt: number, kick: number) {
  const { direction } = escapeRoute();
  const [startX, startY] = [AGENT_ORB[0] + direction * 8, AGENT_ORB[1] - 8];
  const [wristX, wristY] = wrist;
  const reach = Math.hypot(wristX - startX, wristY - startY) * 0.62;
  const since = clock.position - RUNAWAY.drawn;
  const sway = Math.sin(since * 19) * Math.exp(-since * 4) * 16 + kick * 22;
  const [towardX, towardY] = rotate(tilt, 0.72, 0.7 * -direction);
  const bow =
    `M${shortAt(startX, startY)}` +
    `C${shortAt(startX + direction * reach * 0.2 + sway, startY - reach * 0.75)} ` +
    `${shortAt(wristX + towardX * reach, wristY + towardY * reach + sway)} ` +
    shortAt(wristX, wristY);
  for (const sleeve of sleeves) sleeve.setAttribute('d', bow);
}

/**
 * A hand comes out from behind the orb on a long rubber arm, follows the noise,
 * fires once, twirls the gun and is gone. The orb itself never turns round.
 */
export function renderHand() {
  const { direction, gun: held } = escapeRoute();
  const { drawn, holstered } = RUNAWAY;
  const isOut = isBetween(drawn, holstered + 0.54);
  setOpacity(flash, isBetween(TOY_FIRED, TOY_FIRED + 0.09) ? 1 : 0);
  for (const part of [gun, arm]) part.fade(isOut ? 1 : 0);
  if (!isOut) return;

  const away = rise(holstered + 0.28, holstered + 0.54) ** 1.4;
  const out = Math.max(0, spring(drawn, 10, 16) * (1 - away));
  const kick = recoil();
  const aim = aimAtMessage();
  const raising = (1 - clamp((clock.position - drawn) / 0.3)) * 1.5;
  const tilt = aim + direction * (raising + away * 0.9 - kick * 0.42);
  const [pushX, pushY] = rotate(aim, kick * 30, 0);
  const reached = clamp(out, 0, 1.25);
  const x = mix(AGENT_ORB[0], held[0], reached) + pushX;
  const y = mix(AGENT_ORB[1], held[1], reached) + pushY;
  const size = handSize() * Math.min(1.06, out ** 0.7);
  gun.place(x, y, 66);
  arm.place(0, 0, 62);

  hand.setAttribute(
    'transform',
    `rotate(${short((tilt * 180) / Math.PI, 2)}) scale(${short(size, 3)} ${short(size * -direction, 3)})`,
  );
  const twirl = ease(holstered, holstered + 0.3, clock.position) * 720;
  toy.setAttribute('transform', `rotate(${short(twirl)} -12 -7)`);
  const squeeze =
    5 * pulse(TOY_FIRED - 0.1, TOY_FIRED, TOY_FIRED + 0.12, TOY_FIRED + 0.25);
  triggerFinger.setAttribute('transform', `translate(${short(squeeze, 2)} 0)`);
  const [wristX, wristY] = rotate(tilt, 49 * size, 38 * size * -direction);
  bendArm([x + wristX, y + wristY], tilt, kick);
}
