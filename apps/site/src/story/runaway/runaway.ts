import { isBetween, isPrepainting } from '../timeline/clock.ts';
import { arm, gun, renderHand } from './hand.ts';
import { message, renderMessage } from './message.ts';
import { RUNAWAY } from './moments.ts';
import { renderShot, shot } from './shot.ts';

const drawings = [message, arm, gun, shot];

/** One of the agent's messages makes a run for it. */
export function renderRunaway() {
  if (isPrepainting()) for (const drawing of drawings) drawing.show(0);
  else if (isBetween(RUNAWAY.peeks, RUNAWAY.gone)) {
    renderMessage();
    renderHand();
    renderShot();
  } else for (const drawing of drawings) drawing.fade(0);
}
