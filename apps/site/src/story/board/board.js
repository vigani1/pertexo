import { camera, projectPoint } from '../camera/view.js';
import { viewport } from '../camera/viewport.js';
import { clock, pulse, storyEase } from '../clock.js';
import { stage } from '../elements.js';
import { clamp, ease } from '../interpolation.js';
import { webgl } from '../orb/webgl.js';
import { animateRunawayMessage } from '../runaway/runaway.js';
import { renderAgent } from './agent.js';
import {
  renderAssistant,
  renderOrderUpdates,
  renderPublishing,
  renderStepPicker,
} from './authoring.js';
import {
  board,
  showBoardElement,
  softenBoardElement,
  toggleBoardClass,
} from './board-elements.js';
import {
  agentOutput,
  approvalPanel,
  assistantPanel,
  cards,
  dayCounter,
  editorToolbar,
  notice,
  orderUpdates,
  picks,
  quiet,
  retryPanel,
  route,
  runList,
  runPanel,
  savedLabels,
  wires,
} from './board-markup.js';
import { cardRevealTime } from './light-waves.js';
import {
  renderApproval,
  renderIteration,
  renderOutage,
  renderPassingDays,
  renderRecovery,
  renderRunPanels,
} from './running.js';
import { CHOICE_WIDTH, choicePosition } from './step-picker.js';
import { APPROVAL_PANEL, approvalOrbPosition } from './workflow-layout.js';
import {
  APPLY_DRAFT,
  PLACE_DRAFT,
  RUN_LIST_X,
  RUN_PANEL_X,
  cardHeight,
  cardWidth,
  connections,
  positionWorkflow,
  workflowCards,
} from './workflow.js';

let previousPortrait = null;
function layoutBoard() {
  // the few parts that sit elsewhere on a phone
  if (previousPortrait === viewport.portrait) return;
  previousPortrait = viewport.portrait;
  const p = viewport.portrait,
    put = (e, x, y, W) =>
      Object.assign(e.style, {
        left: x + 'px',
        top: y + 'px',
        width: W + 'px',
      });
  put(editorToolbar, p ? 796 : 400, -184, p ? 370 : 766);
  orderUpdates.forEach(({ element }) =>
    put(element, p ? -172 : -262, p ? -176 : -34, 206),
  );
  put(quiet, p ? -69 : -159, p ? -8 : 134);
  put(
    dayCounter,
    approvalOrbPosition()[0] + (p ? 56 : 0),
    approvalOrbPosition()[1] + (p ? -4 : 54),
  );
  picks.forEach((l, k) =>
    l.forEach((e, i) =>
      put(e, choicePosition(k, i)[0], choicePosition(k, i)[1], CHOICE_WIDTH),
    ),
  );
  put(retryPanel, p ? 308 : 330, 96, 268);
  put(
    approvalPanel,
    p ? 594 : APPROVAL_PANEL[0],
    APPROVAL_PANEL[1],
    p ? 356 : APPROVAL_PANEL[2],
  );
  put(runPanel, RUN_PANEL_X, -206, p ? 356 : 800);
  put(runList, RUN_LIST_X, -206, p ? 380 : 870);
  put(assistantPanel, p ? 1654 : 1330, p ? -316 : -286, p ? 356 : 372);
  put(agentOutput, p ? 1664 : 1912, -214, p ? 336 : 338);
  put(
    notice,
    p ? RUN_LIST_X + 12 : RUN_LIST_X + 252,
    p ? 150 : 96,
    p ? 356 : 440,
  );
}
function renderBoard() {
  const early = clock.position < 0.4;
  toggleBoardClass(stage, 'early', early); // behind the cover every part is painted once, unseen, so nothing stutters when it first appears
  positionWorkflow();
  layoutBoard();
  board.style.transform = camera.matrix.toString();
  workflowCards.forEach((n, i) => {
    const e = cards[i],
      a = cardRevealTime(n),
      p = clamp((clock.position - a) / 0.55),
      fall =
        i === 6 && clock.position < PLACE_DRAFT
          ? 1 - clamp((clock.position - PLACE_DRAFT + 0.22) / 0.22) ** 2.4
          : 0,
      up = 1 - Math.exp(-5.5 * p) * Math.cos(p * 7.5),
      on =
        i === 6
          ? ease(7.36, 7.42, clock.position)
          : ease(a, a + 0.1, clock.position),
      far = 1 - storyEase(45.3, 46);
    showBoardElement(
      e,
      on *
        far *
        (i === 5 && clock.position > 30
          ? 0.75 * (1 - storyEase(30.3, 30.8))
          : i === 7 || (viewport.portrait && i === 5)
            ? 1 - pulse(9.5, 10, 11.9, 12.5) * (i === 7 ? 0.68 : 0.95)
            : 1) *
        clamp(
          (2.4 -
            projectPoint(n.x + cardWidth(n) / 2, n.y + 30)[2] / camera.view.z) /
            0.35,
        ),
      fall * -65,
      1,
      i !== 6 && p < 1 ? (1 - up) * 26 : 0,
      i !== 6 && p < 1 ? (1 - up) * -88 : 0,
    );
    const g = (e.glowEdge ??= e.querySelector('.edge')),
      go = ease(n.startTime, n.startTime + 0.34, clock.position),
      flash = Math.max(
        pulse(a, a + 0.12, a + 0.2, a + 0.75),
        i === 0 ? pulse(13.84, 13.92, 14.1, 14.6) : 0,
      ),
      far2 = early
        ? 0
        : Math.max(
            flash,
            i !== 5 && clock.position >= n.startTime
              ? (1 - storyEase(n.finishTime + 0.02, n.finishTime + 0.4)) *
                  (i === 1 || clock.position < 21.4 || clock.position > 24.4
                    ? 1
                    : 0)
              : 0,
          );
    g.style.opacity = far2;
    g.style.clipPath =
      flash > 0 || go >= 1 ? '' : `inset(-30px ${100 - 100 * go}% -30px -30px)`;
    softenBoardElement(e, n.x, n.y, cardWidth(n), cardHeight(n));
    const s =
      clock.position >= n.finishTime
        ? 'done'
        : clock.position >= n.startTime
          ? 'work'
          : '';
    toggleBoardClass(
      e,
      'done',
      (early && i === 3) || (s === 'done' && clock.position < 52.8),
    );
    toggleBoardClass(
      e,
      'bad',
      (i === 1 && early) ||
        (i === 1 && clock.position > 17.15 && clock.position < 18.45),
    );
    toggleBoardClass(
      e,
      'held',
      (i === 2 && early) ||
        (i === 2 && clock.position > 26.6 && clock.position < 30.3) ||
        (i === 7 && clock.position < 2.6),
    );
    toggleBoardClass(e, 'proposed', i === 6 && clock.position < APPLY_DRAFT);
  });
  const along = workflowCards[4].x - 1720;
  if (cards[4].storyOffset !== along) {
    cards[4].storyOffset = along;
    cards[4].style.translate = along + 'px 0';
  }
  const moved = workflowCards[4].x + '|' + (clock.position < PLACE_DRAFT);
  if (!webgl && wires.moved !== moved) {
    wires.moved = moved;
    for (const i of [3, 5, 6])
      wires[i].forEach((p) => p.setAttribute('d', route(connections[i])));
  }
  renderAssistant(early);
  renderAgent(early);
  renderPublishing();
  renderOrderUpdates(early);
  renderStepPicker();
  renderIteration(early);
  renderPassingDays(early);
  renderRecovery(early);
  renderApproval();
  renderRunPanels(early);
  renderOutage(early);
  animateRunawayMessage(early);
  savedLabels.forEach((e, i) =>
    showBoardElement(
      e,
      pulse([24.82, 25.28][i], [24.96, 25.42][i], 26.3, 26.7),
    ),
  );
}

export { renderBoard };
