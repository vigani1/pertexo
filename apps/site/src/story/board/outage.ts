import { find, stage } from '../elements.ts';
import { isBetween, isPrepainting, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { boardParts } from './board-part.ts';

const dark = find('#dark', HTMLElement, stage);
const saved = boardParts('saved');
/** The torch finds the finished steps one after the other. */
const FOUND = [24.82, 25.28] as const;

/** The lights go out. Then only what the orb is near can be seen, until they are back. */
export function renderOutage() {
  const flicker = pulse(AT.powerLost, 21.48, 21.52, 21.56) * 0.6;
  const night = rise(21.6, 21.78) * (0.74 + 0.26 * rise(22, 22.7));
  const isOut = isBetween(AT.crashed, 24.7);
  const darkness = isOut
    ? (flicker + night) * (1 - rise(AT.torchLit, 24.6))
    : 0;
  const torch = isBetween(22.8, 26.4) ? rise(AT.torchLit, 24.55) : 0;
  dark.style.opacity = String(
    isPrepainting() ? 0.004 : darkness * 0.88 * (1 - torch),
  );
  stage.classList.toggle('off', darkness > 0.5);
}

export function renderSavedLabels() {
  FOUND.forEach((time, index) => {
    saved[index]?.show(pulse(time, time + 0.14, 26.3, 26.7));
  });
}
