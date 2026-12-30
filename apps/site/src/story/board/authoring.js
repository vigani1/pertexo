import { BOARD_FLOAT } from '../camera/focus.js';
import { viewport } from '../camera/viewport.js';
import { clock, pulse, storyEase } from '../clock.js';
import { byId } from '../elements.js';
import { clamp, ease, mix } from '../interpolation.js';
import { webgl } from '../orb/webgl.js';
import {
  setBoardHtml,
  showBoardElement,
  softenBoardElement,
  statusMark,
  toggleBoardClass,
} from './board-elements.js';
import {
  WISH,
  assistantPanel,
  editorToolbar,
  icons,
  orderUpdates,
  picks,
  quiet,
  typeText,
  wires,
} from './board-markup.js';
import { wireProgress } from './connections.js';
import { CHOICE_HIGHLIGHTS, choicePosition } from './step-picker.js';
import { APPLY_DRAFT, WIRE_DRAW_TIMES } from './workflow.js';

function renderAssistant(early) {
  // the assistant: a request goes in, a draft change comes out, and a person applies it
  const asked = clock.position < 7.55,
    u = storyEase(8.15, 8.8);
  showBoardElement(
    assistantPanel,
    pulse(4.6, 5.05, 9.2, 9.6),
    (1 - storyEase(4.6, 5.05)) * 14,
    1,
    BOARD_FLOAT,
  );
  softenBoardElement(
    assistantPanel,
    viewport.portrait ? 1654 : 1330,
    viewport.portrait ? -316 : -286,
    viewport.portrait ? 356 : 372,
    244,
  );
  assistantPanel.querySelector('.ask1').style.opacity = early
    ? 1
    : asked
      ? 1 - storyEase(7.35, 7.55) * 0.9
      : 0;
  assistantPanel.querySelector('.ask2').style.opacity = early
    ? 1
    : asked
      ? 0
      : storyEase(7.55, 7.8);
  setBoardHtml(
    'wish',
    typeText(
      WISH,
      early ? 99 : WISH.length * clamp((clock.position - 5.1) / 1),
    ),
  );
  setBoardHtml(
    'send',
    clock.position > 6.3 && clock.position < 8
      ? 'Waiting for the model…'
      : 'Send to model',
  );
  toggleBoardClass(
    byId('send'),
    'press',
    clock.position > 6.18 && clock.position < 6.34,
  );
  toggleBoardClass(
    byId('apply'),
    'press',
    clock.position > APPLY_DRAFT - 0.06 && clock.position < APPLY_DRAFT + 0.14,
  );
  Object.assign(byId('you').style, {
    opacity: pulse(8.1, 8.3, 9.1, 9.3),
    transform: `translate(${mix(120, 0, u)}px,${mix(90, 0, u)}px)`,
  });
}
function renderPublishing() {
  wires.forEach(([a, b], i) => {
    const d = ease(...WIRE_DRAW_TIMES[i], clock.position);
    a.style.strokeDashoffset = 1 - d;
    a.style.opacity =
      !webgl && d > 0
        ? (1 - storyEase(45.5, 46.1)) *
          (i === 4 ? 1 - storyEase(30.3, 30.8) : 1)
        : 0;
    const f = wireProgress(i);
    b.style.strokeDashoffset = 1 - f;
    b.style.opacity =
      !webgl && f > 0 && clock.position < 52.8 ? 1 - storyEase(45.7, 46.3) : 0;
  });
  showBoardElement(
    editorToolbar,
    pulse(9.45, 10, 12.3, 12.75),
    (1 - storyEase(9.45, 10)) * -14,
    1,
    BOARD_FLOAT,
  );
  setBoardHtml(
    'live',
    clock.position < 11.45
      ? statusMark('draft') + 'Draft <code>· Saved 2:01 AM</code>'
      : statusMark('good') + 'Live <code>v1</code>',
  );
  setBoardHtml(
    'publish',
    clock.position < 11.05
      ? icons['arrow-up-from-line'] + ' Publish v1'
      : clock.position < 11.45
        ? 'Publishing…'
        : 'No changes since v1',
  );
  toggleBoardClass(byId('publish'), 'go', clock.position < 11.45);
  toggleBoardClass(
    byId('publish'),
    'press',
    clock.position > 11.03 && clock.position < 11.26,
  );
}
function renderOrderUpdates(early) {
  // the same order changes three times in a moment. It waits for quiet and takes the last one.
  orderUpdates.forEach(({ time, element: e }, i) => {
    const come = 1 - (1 - clamp((clock.position - time) / 0.24)) ** 3,
      last = i === orderUpdates.length - 1,
      older = orderUpdates
        .slice(i + 1)
        .reduce((s, u) => s + storyEase(u.time, u.time + 0.2), 0),
      go = storyEase(14.85, 15.3);
    showBoardElement(
      e,
      clamp((clock.position - time) / 0.12) *
        (last
          ? 1 - storyEase(14.95, 15.3)
          : (1 - 0.45 * older) * (1 - storyEase(14.6, 14.85))),
      -24 * older,
      last ? 1 - 0.5 * storyEase(14.9, 15.3) : 1,
      BOARD_FLOAT - 44 * older,
    );
    e.style.translate = `${(come - 1) * 230 - 10 * older + (last ? go * (viewport.portrait ? 120 : 210) : 0)}px ${last && viewport.portrait ? go * 120 : 0}px`;
  });
  quiet.style.opacity = early ? 0.004 : pulse(14.64, 14.69, 14.9, 14.98);
  quiet.style.visibility =
    early || (clock.position > 14.6 && clock.position < 15)
      ? 'visible'
      : 'hidden';
}
function renderStepPicker() {
  // what it might have picked: each lifts and lights as it is considered; then the choice is made and the rest drop back
  picks.forEach((l, k) =>
    l.forEach((e, i) => {
      const z = choicePosition(k, i)[2],
        [from, to] = CHOICE_HIGHLIGHTS[k][i] ?? [99, 99],
        a = k ? 30.74 + 0.07 * i : 12.5 + 0.05 * i,
        b = k ? 32.04 + 0.03 * i : 13.78 + 0.025 * i,
        come = 1 - (1 - clamp((clock.position - a) / 0.38)) ** 3,
        gone = storyEase(b, b + (k ? 0.3 : 0.36)),
        near = pulse(from, from + 0.12, to - 0.04, to + 0.1);
      if (clock.position < 0.4) {
        showBoardElement(e, 0);
        softenBoardElement(e, 0, 0, 1, 1);
        return;
      }
      showBoardElement(
        e,
        clock.position < a || gone >= 1
          ? 0
          : clamp((clock.position - a) / 0.2) *
              (1 - gone) *
              (k ? 1 : mix(clamp(1 + z / 420), 1, near)),
        (1 - come) * (k ? 70 + 62 * i : 0) - 6 * near,
        1,
        z +
          (k ? 70 : 56) * near -
          (1 - come) * (k ? 60 : 220) -
          gone * (k ? 120 : 300),
      );
      e.style.translate = k ? `${(1 - come) * -30 - 18 * near}px 0` : '';
      const blur =
        e.storyOpacity > 0.01
          ? Math.min(
              3,
              Math.round(
                (1 - near) * Math.min(3, Math.abs(z) / (k ? 70 : 80)) * 2 +
                  gone * 3,
              ) / 2,
            )
          : 0;
      if (e.storyBlur !== blur) {
        e.storyBlur = blur;
        e.style.filter = blur
          ? `blur(${blur}px) brightness(${1 - blur * 0.09})`
          : '';
      }
      toggleBoardClass(e, 'on', near > 0.4);
    }),
  );
}

export {
  renderAssistant,
  renderOrderUpdates,
  renderPublishing,
  renderStepPicker,
};
