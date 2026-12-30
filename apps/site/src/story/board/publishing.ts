import { find } from '../elements.ts';
import { clock, isBetween, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { BOARD_FLOAT } from '../workflow/placements.ts';
import { boardPart, showVariant } from './board-part.ts';

const toolbar = boardPart('toolbar');
const version = find('#live', HTMLElement, toolbar.element);
const publish = find('#publish', HTMLElement, toolbar.element);

export function renderPublishing() {
  toolbar.show(pulse(9.45, 10, 12.3, 12.75), {
    y: (1 - rise(9.45, 10)) * -14,
    z: BOARD_FLOAT,
  });
  const isLive = clock.position >= AT.published;
  showVariant(version, isLive ? 'live' : 'draft');
  showVariant(
    publish,
    isLive
      ? 'published'
      : clock.position < AT.publishPressed
        ? 'ready'
        : 'publishing',
  );
  publish.classList.toggle('go', !isLive);
  publish.classList.toggle('press', isBetween(11.03, 11.26));
}
