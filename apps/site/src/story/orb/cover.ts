import { viewport } from '../camera/viewport.ts';
import { stage } from '../elements.ts';
import { clamp, mix } from '../interpolation.ts';
import { clock, rise } from '../timeline/clock.ts';
import { pointer, reducedMotion } from '../visitor.ts';
import type { Orb } from './orb.ts';

/** How far the orb has taken in the pointer, and the hand over the play button. */
const noticed = { pointer: 0, button: 0 };
let openedAt: number | undefined;

/** The opening: the beads settle into a ball, once, and give way to the pointer. */
export function animateCoverOrb(orb: Orb) {
  const upClose = Math.max(1 - rise(0, 0.6), rise(54, 55));
  const [x, y] = pointer.smoothed;
  noticed.pointer = mix(noticed.pointer, pointer.present ? 1 : 0, 0.06);
  orb.touch = [
    ((x + 1) / 2) * viewport.width,
    ((1 - y) / 2) * viewport.height,
    reducedMotion ? 0 : noticed.pointer * upClose,
    upClose,
  ];
  // It is so large here that any more would pull the beads off the ball.
  orb.energy = mix(orb.energy, 0.28, upClose);
  if (reducedMotion || clock.position >= 0.55) return;

  openedAt ??= clock.elapsed;
  const settled = 1 - (1 - clamp((clock.elapsed - openedAt) / 1.7)) ** 4;
  const isInviting = stage.classList.contains('inviting');
  noticed.button = mix(noticed.button, isInviting ? 1 : 0, 0.08);
  orb.loose = Math.max(orb.loose, (1 - settled) * 2.6);
  orb.r *= 0.72 + 0.28 * settled + noticed.button * 0.025;
  orb.glow *= 1 + noticed.button * 0.5;
}
