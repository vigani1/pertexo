import { viewport } from '../camera/viewport.js';
import { clock, pointer, reducedMotion, storyEase } from '../clock.js';
import { stage } from '../elements.js';
import { clamp, mix } from '../interpolation.js';

// The opening: the beads settle into a ball, once, and give way to the pointer.
let coverStart = 0,
  invitation = 0,
  felt = 0;
function animateCoverOrb(orb) {
  const close = Math.max(1 - storyEase(0, 0.6), storyEase(54, 55));
  felt = mix(felt, pointer.present ? 1 : 0, 0.06);
  orb.touch = [
    ((pointer.smoothed[0] + 1) / 2) * viewport.width,
    ((1 - pointer.smoothed[1]) / 2) * viewport.height,
    reducedMotion ? 0 : felt * close,
    close,
  ];
  orb.energy = mix(orb.energy, 0.28, close); // so large, any more would pull the beads off the ball
  if (reducedMotion || clock.position >= 0.55) return;
  coverStart ||= clock.elapsed;
  const settled = 1 - (1 - clamp((clock.elapsed - coverStart) / 1.7)) ** 4,
    inviting = stage.classList.contains('inviting') ? 1 : 0;
  invitation = mix(invitation, inviting, 0.08);
  orb.loose = Math.max(orb.loose, (1 - settled) * 2.6);
  orb.r *= 0.72 + 0.28 * settled + invitation * 0.025;
  orb.glow *= 1 + invitation * 0.5;
}

export { animateCoverOrb };
