import { CHOICE_WIDTH, choicePosition } from '../board/step-picker.js';
import {
  AGENT_ORB_POSITION,
  PUBLISH_BUTTON,
  approvalOrbPosition,
  assistantPromptPosition,
  orderOrbPosition,
  runListOrbPosition,
  runPanelOrbPosition,
} from '../board/workflow-layout.js';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  TOOL_POSITIONS,
  WIRED_STEP_ORDER,
  WIRE_DRAW_TIMES,
  cardWidth,
  connections,
  positionWorkflow,
  wirePoint,
  workflowCards,
} from '../board/workflow.js';
import { BOARD_FLOAT } from '../camera/focus.js';
import { projectPoint } from '../camera/view.js';
import { viewport } from '../camera/viewport.js';
import { clock } from '../clock.js';
import { clamp, ease, mix, mixVector } from '../interpolation.js';
import { coverCenter, coverRadius } from './orb-layout.js';

const approachCard = (i) => () =>
    projectPoint(workflowCards[i].x - 23, workflowCards[i].y + 30, 20),
  exitCard = (i) => () =>
    projectPoint(
      workflowCards[i].x + cardWidth(workflowCards[i]) + 20,
      workflowCards[i].y + 30,
      20,
    ),
  boardAnchor =
    (x, y, z = BOARD_FLOAT) =>
    () =>
      projectPoint(...(typeof x === 'function' ? x() : [x, y]), z);
function followDrawnWire() {
  let j = 4;
  while (j && clock.position < WIRE_DRAW_TIMES[WIRED_STEP_ORDER[j]][0]) j--;
  const i = WIRED_STEP_ORDER[j],
    n = WIRED_STEP_ORDER[j + 1],
    [a, b] = WIRE_DRAW_TIMES[i];
  if (clock.position <= b || j === 4)
    return projectPoint(
      ...wirePoint(connections[i], ease(a, b, clock.position)),
      6,
    );
  const u = ease(b, WIRE_DRAW_TIMES[n][0], clock.position),
    p = mixVector(connections[i].b, connections[n].a, u);
  return projectPoint(
    p[0],
    p[1] - Math.sin(Math.PI * u) * (i === 1 ? 96 : 52),
    6,
  );
} // it carries each wire across, then hops over the card to the next
const hoverChoice = (k, i) => () => {
  const [x, y, z] = choicePosition(k, i);
  return k
    ? projectPoint(x - 22, y + 28, z + 50)
    : projectPoint(x + CHOICE_WIDTH * 0.5, y - 19, z + 40);
};
// Radius zero scales the cover orb to the viewport.
function orbKey(time, position, radius, arcHeight, easingPower) {
  return { time, position, radius, arcHeight, easingPower };
}
const ORB_PATH = [
  orbKey(0, coverCenter, 0),
  orbKey(0.3, coverCenter, 0),
  orbKey(1.05, boardAnchor(112, 30, 8), 30, 0, 2),
  orbKey(1.32, boardAnchor(150, -58, 50), 20, 0, 0.5),
  orbKey(1.7, boardAnchor(172, -64, 50), 18, 0),
  orbKey(2.5, boardAnchor(CARD_WIDTH, 30, 6), 9, 0, 2),
  orbKey(3, boardAnchor(CARD_WIDTH, 30, 6), 9),
  orbKey(4.46, boardAnchor(workflowCards[4].x, 30, 6), 9),
  orbKey(4.52, boardAnchor(1720, 30, 6), 9),
  orbKey(
    5.05,
    boardAnchor(() => assistantPromptPosition()),
    24,
  ),
  orbKey(
    6.25,
    boardAnchor(() => assistantPromptPosition()),
    24,
  ),
  orbKey(6.6, () => projectPoint(workflowCards[4].x - 23, 30, 20), 21, 20, 2.2),
  orbKey(7.1, () => projectPoint(workflowCards[4].x - 23, 30, 20), 21, 0),
  orbKey(7.38, boardAnchor(1832, -86, 20), 22, 10),
  orbKey(7.6, boardAnchor(1832, -21, 20), 22, 0, 2.4),
  orbKey(7.74, boardAnchor(1832, -31, 20), 22, 0, 0.5),
  orbKey(7.88, boardAnchor(1832, -21, 20), 22, 0, 2),
  orbKey(9.25, boardAnchor(1832, -21, 20), 22),
  orbKey(10.2, boardAnchor(PUBLISH_BUTTON[0] + 67, PUBLISH_BUTTON[1] - 32), 16),
  orbKey(
    10.82,
    boardAnchor(PUBLISH_BUTTON[0] + 67, PUBLISH_BUTTON[1] - 40),
    16,
    0,
  ),
  orbKey(
    11.06,
    boardAnchor(PUBLISH_BUTTON[0] + 67, PUBLISH_BUTTON[1] - 9),
    16,
    0,
    2.4,
  ),
  orbKey(
    11.32,
    boardAnchor(PUBLISH_BUTTON[0] + 67, PUBLISH_BUTTON[1] - 42),
    16,
    0,
    0.45,
  ),
  orbKey(
    11.8,
    boardAnchor(PUBLISH_BUTTON[0] + 67, PUBLISH_BUTTON[1] - 36),
    16,
    0,
  ),
  orbKey(12.95, hoverChoice(0, 0), 20, 50),
  orbKey(13.16, hoverChoice(0, 0), 20, 0),
  orbKey(13.42, hoverChoice(0, 1), 20, 26),
  orbKey(13.6, hoverChoice(0, 1), 20, 0),
  orbKey(13.86, boardAnchor(112, -21, 20), 21, 34, 2.2),
  orbKey(13.98, boardAnchor(112, -30, 20), 21, 0, 0.5),
  orbKey(
    14.24,
    boardAnchor(() => orderOrbPosition()),
    22,
    14,
  ),
  orbKey(
    14.68,
    boardAnchor(() => orderOrbPosition()),
    22,
  ),
  orbKey(15.02, approachCard(0), 21),
  orbKey(15.18, approachCard(0), 21),
  orbKey(15.5, exitCard(0), 21, 84),
  orbKey(15.98, approachCard(1), 21, 0),
  orbKey(17.15, approachCard(1), 21),
  orbKey(17.35, boardAnchor(256, -4, 20), 19, 0),
  orbKey(18.25, boardAnchor(246, 30, 20), 23, 0),
  orbKey(18.52, boardAnchor(240, 30, 20), 23, 0),
  orbKey(18.7, approachCard(1), 21, 0),
  orbKey(19.2, approachCard(1), 21),
  orbKey(19.6, exitCard(1), 21, 84),
  orbKey(21.02, boardAnchor(594, 30, 20), 21, 0),
  orbKey(21.4, approachCard(2), 21, 0, 3),
  orbKey(21.52, boardAnchor(612, -2, 20), 21, 0, 0.5),
  orbKey(21.86, boardAnchor(590, 156, 20), 21, 0, 2),
  orbKey(22.1, boardAnchor(552, 108, 20), 21, 0, 0.5),
  orbKey(22.34, boardAnchor(516, 156, 20), 21, 0, 2),
  orbKey(22.48, boardAnchor(494, 140, 20), 21, 0, 0.5),
  orbKey(22.62, boardAnchor(472, 156, 20), 21, 0, 2),
  orbKey(24.4, boardAnchor(440, 156, 20), 21, 0, 0.6),
  orbKey(24.52, boardAnchor(440, 156, 20), 21, 0),
  orbKey(24.92, boardAnchor(236, -74, 40), 21, 10),
  orbKey(25.06, boardAnchor(228, -76, 40), 21, 0),
  orbKey(25.36, boardAnchor(372, -78, 40), 21, 10),
  orbKey(25.5, boardAnchor(384, -78, 40), 21, 0),
  orbKey(25.84, approachCard(2), 21, 0),
  orbKey(26.25, approachCard(2), 21),
  orbKey(
    26.8,
    boardAnchor(() => approvalOrbPosition()),
    30,
  ),
  orbKey(
    29.94,
    boardAnchor(() => approvalOrbPosition()),
    30,
  ),
  orbKey(30.2, approachCard(2), 21, 26),
  orbKey(
    30.4,
    boardAnchor(connections[2].a.time + 6, connections[2].a[1], 20),
    15,
    96,
  ),
  orbKey(30.7, approachCard(7), 21, 0),
  orbKey(30.98, hoverChoice(1, 0), 20, 10),
  orbKey(31.2, hoverChoice(1, 0), 20, 0),
  orbKey(31.36, hoverChoice(1, 1), 20, 8),
  orbKey(31.54, hoverChoice(1, 1), 20, 0),
  orbKey(31.7, hoverChoice(1, 2), 20, 8),
  orbKey(31.86, hoverChoice(1, 2), 20, 0),
  orbKey(32.18, boardAnchor(1134, -22, 30), 24, 40, 2.4),
  orbKey(32.45, boardAnchor(1134, -24, 30), 24, 0),
  orbKey(34, exitCard(7), 21, 0),
  orbKey(34.9, exitCard(7), 21, 0),
  orbKey(35.16, approachCard(3), 21, 0),
  orbKey(35.28, approachCard(3), 21),
  orbKey(35.58, exitCard(3), 21, 84),
  orbKey(35.84, approachCard(6), 21, 0),
  orbKey(35.95, approachCard(6), 21),
  orbKey(36.32, boardAnchor(...AGENT_ORB_POSITION, 20), 26, 30),
  orbKey(37.08, boardAnchor(...AGENT_ORB_POSITION, 20), 26, 0),
  orbKey(37.24, boardAnchor(1832, CARD_HEIGHT, 8), 13, 0, 2),
  orbKey(
    37.5,
    boardAnchor(TOOL_POSITIONS[0][0] + 88, TOOL_POSITIONS[0][1] - 15, 10),
    15,
    0,
    1,
  ),
  orbKey(
    37.68,
    boardAnchor(TOOL_POSITIONS[0][0] + 88, TOOL_POSITIONS[0][1] - 34, 10),
    16,
    0,
    0.5,
  ),
  orbKey(
    37.86,
    boardAnchor(TOOL_POSITIONS[0][0] + 88, TOOL_POSITIONS[0][1] - 16, 10),
    16,
    0,
    2,
  ),
  orbKey(
    38.4,
    boardAnchor(TOOL_POSITIONS[0][0] + 88, TOOL_POSITIONS[0][1] - 16, 10),
    16,
    0,
  ),
  orbKey(38.64, boardAnchor(1832, CARD_HEIGHT, 8), 14, 0),
  orbKey(38.82, boardAnchor(...AGENT_ORB_POSITION, 20), 27, 0, 0.6),
  orbKey(43.6, boardAnchor(...AGENT_ORB_POSITION, 20), 27, 0),
  orbKey(43.86, exitCard(6), 21, 20),
  orbKey(44.34, approachCard(4), 21, 0),
  orbKey(44.46, approachCard(4), 21),
  orbKey(44.76, exitCard(4), 21, 84),
  orbKey(
    45.7,
    boardAnchor(() => runPanelOrbPosition()),
    40,
  ),
  orbKey(
    47.8,
    boardAnchor(() => runPanelOrbPosition()),
    40,
  ),
  orbKey(
    48.9,
    boardAnchor(() => runListOrbPosition()),
    50,
  ),
  orbKey(
    52.8,
    boardAnchor(() => runListOrbPosition()),
    50,
  ),
  orbKey(54.5, coverCenter, 0),
];
function sampleOrbPath() {
  positionWorkflow();
  let i = ORB_PATH.findIndex((key) => key.time > clock.position);
  if (i < 0) i = ORB_PATH.length;
  const a = ORB_PATH[Math.max(0, i - 1)],
    b = ORB_PATH[Math.min(ORB_PATH.length - 1, i)],
    u =
      a === b
        ? 0
        : b.easingPower
          ? b.easingPower >= 1
            ? clamp((clock.position - a.time) / (b.time - a.time)) **
              b.easingPower
            : 1 -
              (1 - clamp((clock.position - a.time) / (b.time - a.time))) **
                (1 / b.easingPower)
          : ease(a.time, b.time, clock.position),
    p = a.position(),
    q = b.position(); // it falls, and it bounces
  const size = (e, s) =>
    e.radius <= 0
      ? coverRadius() * (e.radius ? -e.radius : 1)
      : e.radius *
        (viewport.portrait && e.radius >= 30
          ? e.radius === 50
            ? 0.42
            : 0.62
          : 1) *
        s[2];
  let x = mix(p[0], q[0], u),
    y = mix(p[1], q[1], u);
  y -=
    Math.sin(Math.PI * u) *
    (b.arcHeight === undefined
      ? Math.min(70, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.16)
      : b.arcHeight * q[2]);
  let r = Math.exp(mix(Math.log(size(a, p)), Math.log(size(b, q)), u));
  if (clock.position > 3 && clock.position < 4.46) {
    const s = followDrawnWire();
    x = s[0];
    y = s[1];
    r = 9 * s[2];
  }
  if (clock.position > 30.4 && clock.position < 30.7) {
    const s = projectPoint(
      ...wirePoint(
        connections[2],
        0.03 + ease(30.4, 30.7, clock.position) * 0.79,
      ),
      20,
    );
    x = s[0];
    y = s[1];
  }
  return { x, y, r };
}

export { boardAnchor, sampleOrbPath };
