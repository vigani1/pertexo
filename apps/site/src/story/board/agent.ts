import { viewport } from '../camera/viewport.ts';
import { find, setText } from '../elements.ts';
import { clamp, ease } from '../interpolation.ts';
import {
  clock,
  isBetween,
  isPrepainting,
  pulse,
  rise,
} from '../timeline/clock.ts';
import { AT } from '../timeline/moments.ts';
import { reducedMotion } from '../visitor.ts';
import { BOARD_FLOAT } from '../workflow/placements.ts';
import { TOOL_HEIGHT, TOOL_WIDTH, tools } from '../workflow/workflow.ts';
import { BoardLabel, boardPart, typed } from './board-part.ts';

const LETTER =
  '“Hi Ana, 200 more lamps are on their way. The first two must have gone down well.”';
/** The tools stand a little above the board. */
const TOOL_FLOAT = 24;

const toolParts = [
  {
    place: tools.findOrders,
    part: boardPart('tool-findOrders'),
    isCalled: true,
  },
  {
    place: tools.notifyTeam,
    part: boardPart('tool-notifyTeam'),
    isCalled: false,
  },
];
const result = boardPart('toolResult');
const output = boardPart('output');
const letter = find('#letter', HTMLElement, output.element);
const turn = new BoardLabel('turn');

/** The tools swing down under the agent. The one it calls rocks as it is hit. */
function renderTools() {
  toolParts.forEach(({ place, part, isCalled }, index) => {
    const comes = 36.15 + 0.12 * index;
    const swing = clamp((clock.position - comes) / 0.6);
    const hanging = Math.exp(-5 * swing) * Math.cos(swing * 9);
    const since = clock.position - AT.toolCalled;
    const rocking =
      isCalled && since > 0
        ? Math.sin(since * 13) * Math.exp(-since * 3.4) * 20
        : 0;
    part.show(
      ease(comes, comes + 0.12, clock.position) * (1 - rise(42.6, 43)),
      { z: TOOL_FLOAT, tilt: reducedMotion ? 0 : hanging * -85 + rocking },
    );
    part.soften({ ...place, width: TOOL_WIDTH, height: TOOL_HEIGHT });
    part.element.classList.toggle(
      'on',
      isPrepainting() || (isCalled && isBetween(AT.toolCalled, 38.9)),
    );
  });
}

/** What the tool found drops out of it, and is drawn up into the agent. */
function renderResult() {
  const shown = rise(37.6, 37.85);
  const drawnUp = rise(38.15, 38.5);
  result.show(shown * (1 - rise(38.18, 38.38)), {
    y: (1 - shown) * -16 - drawnUp * 60,
    z: TOOL_FLOAT,
    scale: 1 - drawnUp * 0.45,
  });
  const { x, y } = tools.findOrders;
  result.soften({ x, y: y + 70, width: TOOL_WIDTH, height: 80 });
}

function renderOutput() {
  const shown = rise(38.85, 39.15);
  output.show(shown * (1 - rise(43.7, 44.05)), {
    y: (1 - shown) * 12,
    z: BOARD_FLOAT,
    scale: 1 - 0.5 * rise(43.65, 44.05),
  });
  const sent = viewport.portrait ? 0 : rise(43.6, 44.05);
  output.shift(sent * 70, sent * 150);
  setText(letter, typed(LETTER, AT.letterStarted, 4.1));
}

/** Its tools hang under it. It fetches what it needs, then writes. */
export function renderAgent() {
  renderTools();
  renderResult();
  renderOutput();
  turn.show(
    Math.max(pulse(36.4, 36.55, 37, 37.15), pulse(38.85, 39, 40.35, 40.5)),
    isBetween(36.3, 43.8),
  );
  setText(
    turn.element,
    clock.position < 37.9 ? 'Model turn 1' : 'Model turn 2',
  );
}
