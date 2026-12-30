import { clock } from '../clock.js';
import { clamp } from '../interpolation.js';

// The workflow uses the same card sizes as the editor.
/** @typedef {{x: number, y: number, icon: string, hue: string, name: string, type: string, startTime: number, finishTime: number, width?: number, height?: number, ports?: string[]}} WorkflowCard */
/** @type {WorkflowCard[]} */
const workflowCards = [
  {
    x: 0,
    y: 0,
    icon: 'webhook',
    hue: 'aqua',
    name: 'New order',
    type: 'Webhook',
    startTime: 15,
    finishTime: 15.45,
  },
  {
    x: 330,
    y: 0,
    icon: 'globe',
    hue: '',
    name: 'Check stock',
    type: 'HTTP request',
    startTime: 15.98,
    finishTime: 19.55,
  },
  {
    x: 660,
    y: 0,
    icon: 'hand',
    hue: 'violet',
    name: 'Approve order',
    type: 'Approval',
    startTime: 26.6,
    finishTime: 30.3,
    ports: ['approved → Pack each item', 'rejected → Stop run'],
  },
  {
    x: 1390,
    y: 0,
    icon: 'globe',
    hue: '',
    name: 'Create shipment',
    type: 'HTTP request',
    startTime: 35.08,
    finishTime: 35.55,
  },
  {
    x: 1720,
    y: 0,
    icon: 'mail',
    hue: '',
    name: 'Email customer',
    type: 'Send email',
    startTime: 44.3,
    finishTime: 44.7,
  },
  {
    x: 990,
    y: 262,
    icon: 'octagon-x',
    hue: '',
    name: 'Stop run',
    type: 'Finish',
    startTime: 99,
    finishTime: 99,
  },
  {
    x: 1720,
    y: 0,
    icon: 'sparkles',
    hue: '',
    name: 'Write update',
    type: 'Agent',
    startTime: 35.85,
    finishTime: 43.8,
  },
  {
    x: 990,
    y: 0,
    width: 288,
    height: 216,
    icon: 'repeat',
    hue: 'violet',
    name: 'Pack each item',
    type: 'For each',
    startTime: 30.7,
    finishTime: 34.86,
  },
];
const CARD_WIDTH = 224,
  CARD_HEIGHT = 62,
  RUN_PANEL_X = 2490,
  RUN_LIST_X = 3550,
  TOOL_POSITIONS = [
    [1846, 134],
    [1642, 134],
  ],
  TOOL_WIDTH = 176,
  cardHeight = (n) => n.height || (n.ports ? 120 : CARD_HEIGHT),
  cardWidth = (n) => n.width || CARD_WIDTH;
const connections = [
  [workflowCards[0], workflowCards[1]],
  [workflowCards[1], workflowCards[2]],
  [workflowCards[2], workflowCards[7], 79],
  [workflowCards[3], workflowCards[4]],
  [workflowCards[2], workflowCards[5], 104],
].map(([a, b, p = 30]) => ({
  a: [a.x + cardWidth(a), a.y + p],
  b: [b.x, b.y + 30],
}));
connections.push(
  { a: [workflowCards[4].x + CARD_WIDTH, 30], b: [RUN_PANEL_X - 10, 30] },
  { a: [workflowCards[6].x + CARD_WIDTH, 30], b: [workflowCards[4].x, 30] },
  ...TOOL_POSITIONS.map((p) => ({
    a: [workflowCards[6].x + CARD_WIDTH / 2, CARD_HEIGHT],
    b: [p[0] + TOOL_WIDTH / 2, p[1]],
    down: true,
  })),
  {
    a: [workflowCards[7].x + workflowCards[7].width, 30],
    b: [workflowCards[3].x, 30],
  },
);
const WIRED_STEP_ORDER = [0, 1, 2, 9, 3]; // the order the orb draws them in
const wireControlPoints = (e) => {
  const d = (e.b[0] - e.a[0]) * 0.5,
    v = (e.b[1] - e.a[1]) * 0.55;
  return e.down
    ? [
        [e.a[0], e.a[1] + v],
        [e.b[0], e.b[1] - v],
      ]
    : [
        [e.a[0] + d, e.a[1]],
        [e.b[0] - d, e.b[1]],
      ];
};
// Email customer moves aside so the assistant can add Write update.
const MAKE_ROOM = 6.6,
  PLACE_DRAFT = 7.6,
  APPLY_DRAFT = 8.95;
function positionWorkflow() {
  workflowCards[4].x =
    1720 + 330 * (1 - (1 - clamp((clock.position - MAKE_ROOM) / 0.5)) ** 3);
  connections[3].b[0] =
    clock.position < PLACE_DRAFT ? workflowCards[4].x : workflowCards[6].x;
  connections[5].a[0] = workflowCards[4].x + CARD_WIDTH;
  connections[6].b[0] = workflowCards[4].x;
}
const wirePoint = (e, u) => {
  const [p, q] = wireControlPoints(e),
    v = 1 - u,
    X = [e.a[0], p[0], q[0], e.b[0]],
    Y = [e.a[1], p[1], q[1], e.b[1]],
    c = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
  return [0, 1].map((k) => (k ? Y : X).reduce((s, q, i) => s + q * c[i], 0));
};
const WIRE_DRAW_TIMES = [
  [3, 3.2],
  [3.32, 3.52],
  [3.64, 3.84],
  [4.28, 4.46],
  [3.64, 3.94],
  [44.5, 44.9],
  [PLACE_DRAFT, PLACE_DRAFT + 0.1],
  [36.2, 36.5],
  [36.3, 36.6],
  [3.96, 4.16],
]; // when each wire is pulled across
// One order changes twice before the run starts.
const ORDER_UPDATES = [
  { time: 14.02, itemCount: 180 },
  { time: 14.27, itemCount: 196 },
  { time: 14.51, itemCount: 200 },
];

export {
  APPLY_DRAFT,
  CARD_HEIGHT,
  CARD_WIDTH,
  MAKE_ROOM,
  PLACE_DRAFT,
  RUN_LIST_X,
  RUN_PANEL_X,
  ORDER_UPDATES,
  TOOL_POSITIONS,
  TOOL_WIDTH,
  WIRED_STEP_ORDER,
  WIRE_DRAW_TIMES,
  cardHeight,
  cardWidth,
  connections,
  positionWorkflow,
  wireControlPoints,
  wirePoint,
  workflowCards,
};
