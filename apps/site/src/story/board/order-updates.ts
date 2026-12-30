import { viewport } from '../camera/viewport.ts';
import { clamp } from '../interpolation.ts';
import { clock, isBetween, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { BOARD_FLOAT } from '../workflow/placements.ts';
import { ORDER_UPDATES } from '../workflow/workflow.ts';
import { BoardLabel, boardParts } from './board-part.ts';

const requests = boardParts('order');
const quiet = new BoardLabel('quiet');

/** The same order changes in a burst. It waits for quiet and takes the last one. */
export function renderOrderUpdates() {
  const taken = rise(14.85, 15.3);
  requests.forEach((request, index) => {
    const time = ORDER_UPDATES[index]?.time ?? 0;
    const isLast = index === requests.length - 1;
    const waiting = 1 - (1 - clamp((clock.position - time) / 0.24)) ** 3;
    /** How many newer ones have pushed it back. */
    const behind = ORDER_UPDATES.slice(index + 1).reduce(
      (count, newer) => count + rise(newer.time, newer.time + 0.2),
      0,
    );
    const staying = isLast
      ? 1 - rise(AT.orderSettled, 15.3)
      : (1 - 0.45 * behind) * (1 - rise(14.6, 14.85));
    request.show(clamp((clock.position - time) / 0.12) * staying, {
      y: -24 * behind,
      z: BOARD_FLOAT - 44 * behind,
      scale: isLast ? 1 - 0.5 * rise(14.9, 15.3) : 1,
    });
    const slide = (waiting - 1) * 230 - 10 * behind;
    if (!isLast) request.shift(slide);
    else if (viewport.portrait) request.shift(slide + taken * 120, taken * 120);
    else request.shift(slide + taken * 210);
  });
  quiet.show(pulse(14.64, 14.69, 14.9, 14.98), isBetween(14.6, 15));
}
