import { find, setText } from '../elements.ts';
import { clock, isBetween, isPrepainting, pulse } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { board, BoardLabel } from './board-part.ts';

const ITEMS = 200;
const AT_ONCE = 192;
const GOLDEN = 0.618034;

const inner = find('[data-part="iteration"]', HTMLElement, board);
const counter = new BoardLabel('itemCount');

/** When an item comes out of the step: the same sums as leg() in orb.vert. */
function finishTime(item: number) {
  const spread = (item * GOLDEN) % 1;
  const starts = item >= AT_ONCE ? 1.62 + 0.1 * spread : 0.95 + 0.5 * spread;
  return starts + 0.42;
}

const FINISH_TIMES = Array.from({ length: ITEMS }, (_, item) =>
  finishTime(item),
);

/** Two hundred go through one step: how many have come out. */
export function renderIteration() {
  inner.classList.toggle('on', isBetween(33.3, 34.7));
  const since = clock.position - AT.split;
  const done = FINISH_TIMES.filter((time) => since > time).length;
  counter.show(
    done > 0 ? pulse(33.5, 33.7, 34.7, 34.9) : 0,
    isBetween(33.45, 34.95),
  );
  if (isPrepainting() || isBetween(33.4, 35))
    setText(counter.element, `${String(done)} of ${String(ITEMS)} done`);
}
