import { APPROVAL_PANEL, PUBLISH_BUTTON } from '../board/workflow-layout.js';
import {
  CARD_WIDTH,
  MAKE_ROOM,
  PLACE_DRAFT,
  TOOL_POSITIONS,
  workflowCards,
} from '../board/workflow.js';
import { BOARD_FLOAT } from '../camera/focus.js';
import { projectPoint } from '../camera/view.js';
import { viewport } from '../camera/viewport.js';
import { FIRE_TOY } from '../runaway/runaway-timing.js';
import { SPLIT } from './orb-layout.js';
import { boardAnchor } from './orb-path.js';

// light flares along the edge each time something lands (a minus: the edge lies flat): a click, a finished step, a decision
const cardOutputAnchor = (i) => () =>
    projectPoint(workflowCards[i].x + CARD_WIDTH, workflowCards[i].y + 30),
  LIGHT_BURSTS = [
    [
      17.15,
      () => projectPoint(workflowCards[1].x - 2, workflowCards[1].y + 30),
      76,
    ],
    [
      18.7,
      () => projectPoint(workflowCards[1].x - 2, workflowCards[1].y + 30),
      40,
    ],
    [11.08, boardAnchor(PUBLISH_BUTTON[0] + 67, PUBLISH_BUTTON[1] + 1), -74],
    [workflowCards[0].finishTime, cardOutputAnchor(0), 34],
    [workflowCards[1].finishTime, cardOutputAnchor(1), 40],
    [MAKE_ROOM, () => projectPoint(1718, 30, 10), 64],
    [PLACE_DRAFT, boardAnchor(1832, 2, 10), -96],
    [
      37.5,
      boardAnchor(TOOL_POSITIONS[0][0] + 88, TOOL_POSITIONS[0][1] + 1, 8),
      -70,
    ],
    [workflowCards[6].finishTime, cardOutputAnchor(6), 34],
    [
      25.84,
      () => projectPoint(workflowCards[2].x - 2, workflowCards[2].y + 30),
      70,
    ],
    [
      21.4,
      () => projectPoint(workflowCards[2].x - 2, workflowCards[2].y + 30),
      84,
    ],
    [
      29.92,
      () =>
        projectPoint(
          APPROVAL_PANEL[0] + (viewport.portrait ? 236 : 320),
          APPROVAL_PANEL[1] + 112,
          BOARD_FLOAT,
        ),
      -80,
    ],
    [workflowCards[3].finishTime, cardOutputAnchor(3), 34],
    [13.86, boardAnchor(112, 1, 8), -70],
    [32.18, boardAnchor(1134, 1, 8), -90],
    [SPLIT, boardAnchor(1134, -24, 30), 120],
    [
      workflowCards[7].finishTime,
      () => projectPoint(workflowCards[7].x + workflowCards[7].width, 30),
      64,
    ],
    [workflowCards[4].finishTime, cardOutputAnchor(4), 34],
  ];
// where it gets squashed: when, which way, how much
const ORB_IMPACTS = [
  [FIRE_TOY, -1, 0.3],
  [1.05, 1, 0.36],
  [MAKE_ROOM, -1, 0.34],
  [PLACE_DRAFT, 1, 0.36],
  [7.88, 1, 0.15],
  [11.04, 1, 0.35],
  [37.5, 1, 0.34],
  [13.86, 1, 0.34],
  [29.94, -1, 0.26],
  [32.18, 1, 0.36],
  [34.8, -1, 0.2],
  [37.86, 1, 0.2],
  [17.15, -1, 0.34],
  [18.7, -1, 0.3],
  [21.4, -1, 0.34],
  [21.86, 1, 0.32],
  [22.34, 1, 0.3],
  [22.62, 1, 0.15],
];
// where the torch points while it looks for its place
const SEARCHLIGHT_KEYS = [
  { time: 24.42, x: 640, y: 190 },
  { time: 24.54, x: 560, y: 150 },
  { time: 24.7, x: 330, y: 96 },
  { time: 24.9, x: 112, y: 40 },
  { time: 25.06, x: 112, y: 40 },
  { time: 25.34, x: 442, y: 40 },
  { time: 25.5, x: 442, y: 40 },
  { time: 25.74, x: 690, y: 44 },
  { time: 26.1, x: 690, y: 44 },
];

export { LIGHT_BURSTS, ORB_IMPACTS, SEARCHLIGHT_KEYS };
