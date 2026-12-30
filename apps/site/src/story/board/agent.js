import { BOARD_FLOAT } from '../camera/focus.js';
import { viewport } from '../camera/viewport.js';
import { clock, pulse, reducedMotion, storyEase } from '../clock.js';
import { clamp, ease } from '../interpolation.js';
import {
  setBoardHtml,
  showBoardElement,
  softenBoardElement,
  toggleBoardClass,
} from './board-elements.js';
import {
  LETTER,
  agentOutput,
  toolResult,
  tools,
  turnTag,
  typeText,
} from './board-markup.js';
import { TOOL_POSITIONS, TOOL_WIDTH } from './workflow.js';

function renderAgent(early) {
  // the agent: its tools hang under it, it fetches what it needs, then writes
  tools.forEach((e, i) => {
    const a = 36.15 + 0.12 * i,
      p = clamp((clock.position - a) / 0.6),
      k = 1 - Math.exp(-5 * p) * Math.cos(p * 9),
      hit =
        i === 0 && clock.position > 37.5
          ? Math.sin((clock.position - 37.5) * 13) *
            Math.exp(-(clock.position - 37.5) * 3.4) *
            20
          : 0;
    showBoardElement(
      e,
      ease(a, a + 0.12, clock.position) * (1 - storyEase(42.6, 43)),
      0,
      1,
      24,
      reducedMotion ? 0 : (1 - k) * -85 + hit,
    );
    softenBoardElement(e, ...TOOL_POSITIONS[i], TOOL_WIDTH, 62);
    toggleBoardClass(
      e,
      'on',
      early || (i === 0 && clock.position > 37.5 && clock.position < 38.9),
    );
  });
  const drawn = storyEase(38.15, 38.5);
  showBoardElement(
    toolResult,
    pulse(37.6, 37.85, 38.18, 38.38),
    (1 - storyEase(37.6, 37.85)) * -16 - drawn * 60,
    1 - drawn * 0.45,
    24,
  );
  softenBoardElement(
    toolResult,
    TOOL_POSITIONS[0][0],
    TOOL_POSITIONS[0][1] + 70,
    TOOL_WIDTH,
    80,
  );
  showBoardElement(
    agentOutput,
    pulse(38.85, 39.15, 43.7, 44.05),
    (1 - storyEase(38.85, 39.15)) * 12,
    1 - 0.5 * storyEase(43.65, 44.05),
    BOARD_FLOAT,
  );
  agentOutput.style.translate = viewport.portrait
    ? ''
    : `${storyEase(43.6, 44.05) * 70}px ${storyEase(43.6, 44.05) * 150}px`;
  setBoardHtml(
    'letter',
    typeText(
      LETTER,
      early ? 99 : LETTER.length * clamp((clock.position - 39.1) / 4.1),
    ),
  );
  turnTag.style.opacity = early
    ? 0.004
    : Math.max(pulse(36.4, 36.55, 37, 37.15), pulse(38.85, 39, 40.35, 40.5));
  turnTag.style.visibility =
    early || (clock.position > 36.3 && clock.position < 43.8)
      ? 'visible'
      : 'hidden';
  setBoardHtml(
    turnTag,
    clock.position < 37.9 ? 'Model turn 1' : 'Model turn 2',
  );
}

export { renderAgent };
