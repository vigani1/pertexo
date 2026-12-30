import { find, findAll, setText } from '../elements.ts';
import { short } from '../geometry.ts';
import { clamp } from '../interpolation.ts';
import {
  clock,
  isBetween,
  isPrepainting,
  pulse,
  rise,
} from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { BOARD_FLOAT, panelPlace } from '../workflow/placements.ts';
import { BoardLabel, boardPart } from './board-part.ts';

/** The wait before the second try, in the run's own seconds. */
const WAIT = 1.2;
/** When each line of what happened comes in. */
const ENTRIES = [17.3, AT.retryScheduled, 19.25] as const;

const panel = boardPart('retry');
const entries = findAll('li', HTMLElement, panel.element);
const wait = find('#wait', HTMLElement, panel.element);
const counter = new BoardLabel('retryCount');

export function renderRetry() {
  const shown = rise(17.25, 17.6);
  panel.show(shown * (1 - rise(20.5, 21)), {
    y: (1 - shown) * 10,
    z: BOARD_FLOAT,
  });
  panel.soften(panelPlace('retry'));
  ENTRIES.forEach((time, index) => {
    const entry = entries[index];
    if (entry)
      entry.style.opacity = String(
        isPrepainting() ? 1 : rise(time, time + 0.25),
      );
  });

  const waited = clamp((clock.position - AT.retryScheduled) / 0.85);
  const left = `${short(WAIT * (1 - waited))}s`;
  const isWaiting = clock.position < AT.retryStarted;
  setText(wait, isWaiting ? `retries in ${left}` : `waited ${short(WAIT)}s`);
  setText(counter.element, isWaiting ? `again in ${left}` : 'try 2');
  counter.show(pulse(17.6, 17.75, 19.2, 19.4), isBetween(17.5, 19.5));
}
