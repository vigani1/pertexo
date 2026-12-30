import { viewport } from '../camera/viewport.ts';
import { find, findAll } from '../elements.ts';
import { at, percent } from '../geometry.ts';
import { ease } from '../interpolation.ts';
import { clock, isPrepainting, pulse, rise } from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { BOARD_FLOAT, orbPlace, panelPlace } from '../workflow/placements.ts';
import { isRunning, RUN_LANES } from '../workflow/run-lanes.ts';
import { RUN_LIST_X } from '../workflow/workflow.ts';
import { board, boardPart } from './board-part.ts';

const runPanel = boardPart('run');
const rows = findAll('.row', HTMLElement, runPanel.element).map((row) => ({
  row,
  track: find('.track', HTMLElement, row),
}));

const runList = boardPart('runList');
const lanes = findAll('.lane > div', HTMLElement, runList.element);
const threads = findAll('.into:not(.stream)', SVGPathElement, board);
/** The light along a thread, for the workflows with a run going on. */
const streams = new Map(
  RUN_LANES.flatMap((lane, index) => (isRunning(lane) ? [index] : [])).map(
    (lane, index) => [
      lane,
      { index, path: findAll('.stream', SVGPathElement, board)[index] },
    ],
  ),
);
const notice = boardPart('notice');

/** One run: its rows come in, and each draws its line. */
export function renderRunPanel() {
  const shown = rise(AT.runOpened, 45.7);
  runPanel.show(shown * (1 - rise(47.9, 48.5)), { y: (1 - shown) * 16 });
  const early = isPrepainting();
  rows.forEach(({ row, track }, index) => {
    const later = 0.1 * index;
    const drawn = ease(45.7 + later, 46.6 + later, clock.position);
    row.style.opacity = String(early ? 1 : rise(45.6 + later, 46 + later));
    track.style.clipPath = early
      ? ''
      : `inset(-20px calc(${percent(100 - 100 * drawn)} - 12px) -20px -12px)`;
  });
}

/** From the end of a lane to the side of the orb that faces it. */
function threadRoute(lane: number) {
  const [x, y] = orbPlace('runList');
  const radius = 50;
  if (viewport.portrait) {
    const from = [RUN_LIST_X + 362, -52 + lane * 37] as const;
    return `M${at(...from)} C${at(from[0] + 14, from[1] - 60)} ${at(x + 10, y + 90)} ${at(x, y + radius)}`;
  }
  const from = [RUN_LIST_X + 610, -73 + lane * 47] as const;
  const height = y + (lane - 2) * 9;
  return `M${at(...from)} C${at(from[0] + 50, from[1])} ${at(x - radius - 40, height)} ${at(x - radius, height)}`;
}

function renderThreads() {
  threads.forEach((thread, lane) => {
    const drawn = ease(49.1 + 0.08 * lane, 49.8 + 0.08 * lane, clock.position);
    const visible =
      drawn > 0 && !viewport.portrait
        ? (1 - 0.75 * rise(AT.doubted, 51)) * (1 - rise(52.9, 53.4))
        : 0;
    const route = threadRoute(lane);
    const stream = streams.get(lane);
    thread.setAttribute('d', route);
    thread.style.strokeDashoffset = String(1 - drawn);
    thread.style.opacity = String(visible * (stream ? 1 : 0.4));
    if (!stream?.path) return;
    stream.path.setAttribute('d', route);
    stream.path.style.strokeDashoffset = String(
      1.2 - 1.4 * ((clock.elapsed * 0.8 + stream.index * 0.4) % 1),
    );
    stream.path.style.opacity = String(drawn >= 1 ? visible : 0);
  });
}

/** Every workflow's runs, and the one call it can't be sure about. */
export function renderRunList() {
  const early = isPrepainting();
  const shown = rise(AT.runListOpened, 48.8);
  runList.show(shown * (1 - rise(52.9, 53.6)), { y: (1 - shown) * 16 });
  lanes.forEach((lane, index) => {
    const drawn = ease(48.4 + 0.1 * index, 49.6 + 0.1 * index, clock.position);
    lane.style.clipPath = early
      ? ''
      : `inset(-20px ${percent(100 - 100 * drawn)} -20px -12px)`;
  });
  renderThreads();
  runList.element.classList.toggle('aim', early || clock.position > 50.3);
  notice.show(pulse(50.5, 51, AT.ending, 53.3), {
    y: (1 - rise(50.5, 51)) * 12,
    z: BOARD_FLOAT + 30,
  });
  notice.soften(panelPlace('notice'));
}
