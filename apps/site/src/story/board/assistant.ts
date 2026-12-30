import { find, setText } from '../elements.ts';
import { px } from '../geometry.ts';
import { mix } from '../interpolation.ts';
import {
  clock,
  isBetween,
  isPrepainting,
  pulse,
  rise,
} from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { BOARD_FLOAT, panelPlace } from '../workflow/placements.ts';
import { boardPart, typed } from './board-part.ts';

const WISH =
  'Before the email, write a personal update from the customer’s past orders.';

const panel = boardPart('assistant');
const within = (selector: string) => find(selector, HTMLElement, panel.element);
const question = within('.ask1');
const draft = within('.ask2');
const wish = within('#wish');
const send = within('#send');
const apply = within('#apply');
const visitor = within('#you');

/** A request goes in, a draft change comes out, and a person applies it. */
export function renderAssistant() {
  const early = isPrepainting();
  const shown = rise(4.6, 5.05);
  panel.show(shown * (1 - rise(9.2, 9.6)), {
    y: (1 - shown) * 14,
    z: BOARD_FLOAT,
  });
  panel.soften(panelPlace('assistant'));

  const asking = clock.position < 7.55;
  question.style.opacity = String(
    early ? 1 : asking ? 1 - rise(7.35, 7.55) * 0.9 : 0,
  );
  draft.style.opacity = String(early ? 1 : rise(7.55, 7.8));
  setText(wish, typed(WISH, 5.1, 1));
  setText(send, isBetween(6.3, 8) ? 'Waiting for the model…' : 'Send to model');
  send.classList.toggle('press', isBetween(6.18, 6.34));
  apply.classList.toggle(
    'press',
    isBetween(AT.draftApplied - 0.06, AT.draftApplied + 0.14),
  );
  const arrived = rise(8.15, 8.8);
  visitor.style.opacity = String(pulse(8.1, 8.3, 9.1, 9.3));
  visitor.style.transform = `translate(${px(mix(120, 0, arrived))},${px(mix(90, 0, arrived))})`;
}
