import { at } from '../geometry.ts';
import { clamp, mixPoint } from '../interpolation.ts';
import { clock, isBetween, rise } from '../timeline/clock.ts';
import { Drawing, pose, setOpacity } from './drawing.ts';
import { aimAtMessage, muzzle } from './hand.ts';
import { RUNAWAY, TOY_FIRED } from './moments.ts';
import { escapeRoute, messagePlace } from './route.ts';
import { SHARDS } from './shards.ts';

export const shot = new Drawing('shot');
const rays = shot.shapes('.ray path');
const bits = shot.shapes('.bits path');

/** The shot, and what flies off when it lands. */
export function renderShot() {
  const { frozen } = RUNAWAY;
  const isFlying = isBetween(TOY_FIRED, frozen + 0.5);
  shot.fade(isFlying ? 1 : 0);
  if (!isFlying) return;
  shot.place(0, 0, 80);

  const target = messagePlace(escapeRoute());
  const from = muzzle(aimAtMessage());
  const share = clamp((clock.position - TOY_FIRED) / (frozen - TOY_FIRED));
  const tail = mixPoint(from, target, clamp(share * 1.5 - 0.5));
  const tip = mixPoint(from, target, share);
  for (const ray of rays) {
    ray.setAttribute('d', `M${at(...tail)}L${at(...tip)}`);
    setOpacity(ray, 1 - rise(frozen, frozen + 0.1));
  }

  const spread = 1 - (1 - clamp((clock.position - frozen) / 0.45)) ** 3;
  bits.forEach((bit, index) => {
    const [towardX, towardY] = SHARDS[index]?.toward ?? [0, 0];
    setOpacity(bit, clock.position >= frozen ? 1 - spread ** 2 : 0);
    pose(bit, {
      x: target[0] + towardX * (60 + spread * 78),
      y: target[1] + towardY * (34 + spread * 56) + spread * spread * 18,
      scale: 1 - 0.5 * spread,
      angle: index * 50 + spread * 210,
    });
  });
}
