import { BOARD_FLOAT } from '../camera/focus.js';
import { viewport } from '../camera/viewport.js';
import { clock, pulse, reducedMotion, storyEase } from '../clock.js';
import { byId, stage } from '../elements.js';
import { clamp, ease, mix } from '../interpolation.js';
import { SPLIT } from '../orb/orb-layout.js';
import {
  setBoardHtml,
  showBoardElement,
  softenBoardElement,
  toggleBoardClass,
} from './board-elements.js';
import {
  RUNNING,
  approvalPanel,
  cards,
  dayCounter,
  itemCounter,
  itemFinishTime,
  iterationCard,
  notice,
  retryCounter,
  retryPanel,
  runList,
  runListWires,
  runPanel,
  stream,
} from './board-markup.js';
import { APPROVAL_PANEL, runListOrbPosition } from './workflow-layout.js';
import { RUN_LIST_X } from './workflow.js';

function renderIteration(early) {
  // two hundred go through one step: how many have come out
  toggleBoardClass(
    iterationCard,
    'on',
    clock.position > 33.3 && clock.position < 34.7,
  );
  itemCounter.style.opacity = early ? 0.004 : pulse(33.5, 33.7, 34.7, 34.9);
  itemCounter.style.visibility =
    early || (clock.position > 33.45 && clock.position < 34.95)
      ? 'visible'
      : 'hidden';
  if (clock.position > 33.4 && clock.position < 35) {
    let n = 0;
    for (let i = 0; i < 200; i++)
      n += clock.position - SPLIT > itemFinishTime(i);
    setBoardHtml(itemCounter, n + ' of 200 done');
    if (!early && !n) itemCounter.style.opacity = 0;
  }
}
function renderRecovery(early) {
  showBoardElement(
    retryPanel,
    pulse(17.25, 17.6, 20.5, 21),
    (1 - storyEase(17.25, 17.6)) * 10,
    1,
    BOARD_FLOAT,
  );
  softenBoardElement(retryPanel, 330, 96, 268, 220);
  const li = retryPanel.querySelectorAll('li');
  [17.3, 17.65, 19.25].forEach((a, i) => {
    li[i].style.opacity = early ? 1 : storyEase(a, a + 0.25);
  });
  setBoardHtml(
    'wait',
    clock.position < 18.5
      ? `retries in ${(1.2 * (1 - clamp((clock.position - 17.65) / 0.85))).toFixed(1)}s`
      : 'waited 1.2s',
  );
  retryCounter.style.opacity = early ? 0.004 : pulse(17.6, 17.75, 19.2, 19.4);
  setBoardHtml(
    retryCounter,
    clock.position < 18.5
      ? 'again in ' +
          (1.2 * (1 - clamp((clock.position - 17.65) / 0.85))).toFixed(1) +
          's'
      : 'try 2',
  );
  const jolt = reducedMotion
    ? 0
    : [17.15, 18.7].reduce(
        (s, a) =>
          s +
          (clock.position > a && clock.position < a + 0.5
            ? Math.sin((clock.position - a) * 26) *
              (1 - (clock.position - a) * 2) *
              5
            : 0),
        0,
      );
  if (cards[1].storyJolt !== jolt) {
    cards[1].storyJolt = jolt;
    cards[1].style.translate = jolt ? jolt + 'px 0' : '';
  }
  const bump =
    !reducedMotion && clock.position > 21.4 && clock.position < 21.9
      ? Math.sin((clock.position - 21.4) * 28) *
        (1 - (clock.position - 21.4) * 2) *
        9
      : 0;
  if (cards[2].storyJolt !== bump) {
    cards[2].storyJolt = bump;
    cards[2].style.translate = bump ? bump + 'px 0' : '';
  }
  retryCounter.style.visibility =
    early || (clock.position > 17.5 && clock.position < 19.5)
      ? 'visible'
      : 'hidden';
}
function renderPassingDays(early) {
  // the days go by while it sleeps
  const sleep = pulse(27.6, 27.8, 29.7, 29.9);
  dayCounter.style.opacity = early ? 0.004 : sleep;
  dayCounter.style.visibility =
    early || (clock.position > 27.5 && clock.position < 30)
      ? 'visible'
      : 'hidden';
  setBoardHtml(
    dayCounter,
    'day ' + Math.min(4, 1 + Math.floor(3.3 * storyEase(27.75, 29.55))),
  );
  const sky = byId('day');
  sky.style.opacity = early ? 0.004 : reducedMotion ? 0 : sleep;
  sky.style.visibility = early || sleep > 0 ? 'visible' : 'hidden';
  sky.style.transform = `translateX(${-75 * ((3 * storyEase(27.75, 29.55)) % 1)}%)`;
}
function renderApproval() {
  showBoardElement(
    approvalPanel,
    pulse(26.85, 27.3, 30.35, 30.7),
    (1 - storyEase(26.85, 27.3)) * 12,
    1,
    BOARD_FLOAT,
  );
  softenBoardElement(
    approvalPanel,
    viewport.portrait ? 594 : APPROVAL_PANEL[0],
    APPROVAL_PANEL[1],
    viewport.portrait ? 356 : APPROVAL_PANEL[2],
    APPROVAL_PANEL[3],
  );
  const ok = clock.position > 29.95;
  setBoardHtml('asked', ok ? 'Approved by Sam' : 'Waiting');
  toggleBoardClass(approvalPanel, 'ok', ok);
  toggleBoardClass(
    byId('yes'),
    'press',
    clock.position > 29.8 && clock.position < 30,
  );
  const wh = storyEase(28.7, 29.65);
  Object.assign(byId('who').style, {
    opacity: pulse(28.6, 28.9, 30.3, 30.6),
    transform: `translate(${mix(viewport.portrait ? 40 : 150, 0, wh)}px,${mix(110, 0, wh)}px)`,
  });
}
function renderRunPanels(early) {
  showBoardElement(
    runPanel,
    pulse(45.1, 45.7, 47.9, 48.5),
    (1 - storyEase(45.1, 45.7)) * 16,
  );
  runPanel.querySelectorAll('.row').forEach((r, i) => {
    const o = storyEase(45.6 + 0.1 * i, 46 + 0.1 * i);
    r.style.opacity = early ? 1 : o;
    r.lastChild.style.clipPath = early
      ? ''
      : `inset(-20px calc(${100 - 100 * ease(45.7 + 0.1 * i, 46.6 + 0.1 * i, clock.position)}% - 12px) -20px -12px)`;
  });
  showBoardElement(
    runList,
    pulse(48.2, 48.8, 52.9, 53.6),
    (1 - storyEase(48.2, 48.8)) * 16,
  );
  runList.querySelectorAll('.lane').forEach((r, i) => {
    r.lastChild.style.clipPath = early
      ? ''
      : `inset(-20px ${100 - 100 * ease(48.4 + 0.1 * i, 49.6 + 0.1 * i, clock.position)}% -20px -12px)`;
  });
  const o = runListOrbPosition();
  runListWires.forEach((e, i) => {
    const a = viewport.portrait
        ? [RUN_LIST_X + 362, -52 + i * 37]
        : [RUN_LIST_X + 610, -73 + i * 47],
      r = 50,
      d = ease(49.1 + 0.08 * i, 49.8 + 0.08 * i, clock.position);
    e.setAttribute(
      'd',
      viewport.portrait
        ? `M${a} C${a[0] + 14} ${a[1] - 60} ${o[0] + 10} ${o[1] + 90} ${o[0]} ${o[1] + r}`
        : `M${a} C${a[0] + 50} ${a[1]} ${o[0] - r - 40} ${o[1] + (i - 2) * 9} ${o[0] - r} ${o[1] + (i - 2) * 9}`,
    );
    e.style.strokeDashoffset = 1 - d;
    const lit = RUNNING.indexOf(i),
      seen =
        d && !viewport.portrait
          ? (1 - 0.75 * storyEase(50.4, 51)) * (1 - storyEase(52.9, 53.4))
          : 0;
    e.style.opacity = seen * (lit < 0 ? 0.4 : 1);
    if (lit >= 0) {
      const s = stream[lit];
      s.setAttribute('d', e.getAttribute('d'));
      s.style.strokeDashoffset =
        1.2 - 1.4 * ((clock.elapsed * 0.8 + lit * 0.4) % 1);
      s.style.opacity = d >= 1 ? seen : 0;
    }
  });
  toggleBoardClass(runList, 'aim', early || clock.position > 50.3);
  showBoardElement(
    notice,
    pulse(50.5, 51, 52.8, 53.3),
    (1 - storyEase(50.5, 51)) * 12,
    1,
    BOARD_FLOAT + 30,
  );
  softenBoardElement(
    notice,
    viewport.portrait ? RUN_LIST_X + 12 : RUN_LIST_X + 252,
    viewport.portrait ? 150 : 96,
    440,
    120,
  );
}
function renderOutage(early) {
  // the lights go out; then only what the orb is near can be seen, until they come back
  const off =
      clock.position > 21.4 && clock.position < 24.7
        ? (pulse(21.44, 21.48, 21.52, 21.56) * 0.6 +
            storyEase(21.6, 21.78) * (0.74 + 0.26 * storyEase(22, 22.7))) *
          (1 - storyEase(24.42, 24.6))
        : 0,
    seek =
      clock.position > 22.8 && clock.position < 26.4
        ? storyEase(24.42, 24.55)
        : 0;
  byId('dark').style.opacity = early ? 0.004 : off * 0.88 * (1 - seek);
  stage.classList.toggle('off', off > 0.5);
}

export {
  renderApproval,
  renderIteration,
  renderOutage,
  renderPassingDays,
  renderRecovery,
  renderRunPanels,
};
