import iconShapes from '../icons.json';
import { createRunawayArtwork } from '../runaway/runaway-artwork.js';
import { appendBoardElement, board, statusMark } from './board-elements.js';
import { CHOICE_WIDTH, STEP_CHOICES } from './step-picker.js';
import { APPROVAL_PANEL } from './workflow-layout.js';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  RUN_LIST_X,
  RUN_PANEL_X,
  ORDER_UPDATES,
  TOOL_POSITIONS,
  TOOL_WIDTH,
  cardHeight,
  cardWidth,
  connections,
  wireControlPoints,
  workflowCards,
} from './workflow.js';

const icons = Object.fromEntries(
  Object.entries(iconShapes).map(([name, shapes]) => [
    name,
    `<svg aria-hidden="true" viewBox="0 0 24 24">${shapes}</svg>`,
  ]),
);
const cards = workflowCards.map((n) => {
  const e = appendBoardElement(
    'node ' + n.hue + (n.width ? ' loop' : ''),
    n.width
      ? `<span class="tile">${icons[n.icon]}</span><span><b>${n.name}</b><small>${n.type}</small></span><code class="then">done</code><div class="io"><span><i>body</i> ← item · ordinal</span><span>result →</span></div><div class="body"><div class="mini"><span class="tile">${icons.globe}</span><span><b>Print label</b><small>HTTP request</small></span><u class="in"></u><u class="out"></u></div></div><footer><em>${icons.repeat} up to 200 items</em><em>192 at a time</em></footer><u class="in"></u><u class="out"></u><i class="edge"></i>`
      : `<span class="tile">${icons[n.icon]}</span><span><b>${n.name}</b><small>${n.type}</small></span>` +
          (n.ports
            ? `<p>${n.ports.map((p) => `<code>${p}</code>`).join('')}</p>`
            : '') +
          (n.icon === 'webhook' ? '' : '<u class="in"></u>') +
          '<i class="edge"></i>' +
          (n.icon === 'octagon-x'
            ? ''
            : n.ports
              ? '<u class="out" style="top:79px"></u><u class="out" style="top:104px"></u>'
              : '<u class="out"></u>'),
    n.x,
    n.y,
    cardWidth(n),
  );
  e.style.height = cardHeight(n) + 'px';
  return e;
});
const NS = 'http://www.w3.org/2000/svg',
  svg = document.createElementNS(NS, 'svg');
svg.setAttribute('class', 'wires');
board.prepend(svg);
const line = (d, cls) => {
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  p.setAttribute('class', cls);
  p.setAttribute('pathLength', '1');
  svg.append(p);
  return p;
};
const route = (e) => `M${e.a} C${wireControlPoints(e).join(' ')} ${e.b}`;
const wires = connections.map((e) => {
  const d = route(e);
  return [line(d, 'wire'), line(d, 'flow')];
});
const editorToolbar = appendBoardElement(
  'lens head',
  `<svg class="pattern" viewBox="0 0 64 24"><path d="M4 12h20h18q8 0 14-7M42 12q8 0 14 7"/><circle class="on" cx="4" cy="12" r="3.4"/><circle cx="24" cy="12" r="2.6"/><circle cx="42" cy="12" r="2.6"/><circle cx="57" cy="5" r="2.6"/><circle cx="57" cy="19" r="2.6"/></svg><span><b>Ship an order</b><small id="live"></small></span><em>${icons.check} No issues</em><span class="btn">${icons.play} Run</span><span class="btn go" id="publish"></span>`,
  400,
  -184,
  766,
);
const orderUpdates = ORDER_UPDATES.map(({ time, itemCount }) => ({
  time,
  element: appendBoardElement(
    'lens load',
    `<small>POST /order</small><pre>{\n  "order": <s>"PX-1042"</s>,\n  "items": <s>${itemCount}</s>,\n  "total": <s>${itemCount * 24}</s>\n}</pre>`,
    -262,
    -34,
    206,
  ),
}));
const quiet = appendBoardElement('tick', 'quiet for 5s', -159, 134),
  itemCounter = appendBoardElement('tick', '', 1134, -18),
  dayCounter = appendBoardElement('tick', '', 0, 0);
const picks = STEP_CHOICES.map((l) =>
  l.map(([n, icon, s]) =>
    appendBoardElement(
      'lens pick',
      `<span class="tile">${icons[icon]}</span><span><b>${n}</b><small>${s}</small></span>`,
      0,
      0,
      CHOICE_WIDTH,
    ),
  ),
);
const retryPanel = appendBoardElement(
  'lens story',
  `<h4>Check stock</h4><small class="sub">What happened</small><ul><li>${statusMark('fail')}<span><b>Attempt 1 failed</b><small>2:07:43 AM · 0.42s</small></span></li><li>${statusMark('queue')}<span><b>Retry scheduled</b><small id="wait"></small></span></li><li>${statusMark('good')}<span><b>Attempt 2 succeeded</b><small>2:07:45 AM · 0.18s</small></span></li></ul>`,
  330,
  96,
  268,
);
const approvalPanel = appendBoardElement(
  'lens ask',
  `${statusMark('wait')}<div><b>Approve order</b> <small id="asked">Waiting</small><p>Ship an order / Approve order</p><p class="facts"><span>Order</span> PX-1042 <span>Total</span> €4,800</p></div><div class="two"><span class="btn">Reject</span><span class="btn go" id="yes">Approve</span></div><span id="who"><svg viewBox="0 0 16 18"><path d="M2 1.5 14 9 8.4 10.4 5.4 16z"/></svg>Sam</span>`,
  APPROVAL_PANEL[0],
  APPROVAL_PANEL[1],
  APPROVAL_PANEL[2],
);
const typeText = (s, n) => `${s.slice(0, Math.round(n))}`;
const assistantPanel = appendBoardElement(
  'lens helper',
  `<header><span class="tile">${icons.sparkles}</span><div><b>Assistant</b><small>It proposes changes to your draft. Nothing changes until you apply them.</small></div></header><div class="ask1"><b>What should the workflow do?</b><p id="wish"></p><span class="btn" id="send">Send to model</span></div><div class="ask2"><b>Draft changes</b><small>Added</small><p><code>+</code>Write update</p><small>Changed</small><p><code>~</code>Email customer · inputs</p><footer><em>${statusMark('good')} No publication issues</em><span class="btn">Discard</span><span class="btn go" id="apply">Apply to draft</span></footer></div><span class="who" id="you"><svg viewBox="0 0 16 18"><path d="M2 1.5 14 9 8.4 10.4 5.4 16z"/></svg>You</span>`,
  1330,
  -286,
  372,
);
const WISH =
  'Before the email, write a personal update from the customer’s past orders.';
const tools = [
  ['table-2', 'find_orders', 'Find rows'],
  ['hash', 'notify_team', 'Send Slack message', 'Require approval'],
].map((o, i) =>
  appendBoardElement(
    'lens tool',
    `<span class="tile">${icons[o[0]]}</span><span><b>${o[1]}</b><small>${o[2]}</small>${o[3] ? `<em>${o[3]}</em>` : ''}</span>`,
    TOOL_POSITIONS[i][0],
    TOOL_POSITIONS[i][1],
    TOOL_WIDTH,
  ),
);
const toolResult = appendBoardElement(
  'lens found',
  `<small>Orders</small>${[
    ['PX-0871', 'Desk lamp'],
    ['PX-0977', 'Desk lamp'],
  ]
    .map((r) => `<p><code>${r[0]}</code>${r[1]}</p>`)
    .join('')}`,
  TOOL_POSITIONS[0][0],
  TOOL_POSITIONS[0][1] + 70,
  TOOL_WIDTH,
);
const agentOutput = appendBoardElement(
  'lens output',
  `<b>Output</b><div><code>{1}</code><p><i>text:</i> <s id="letter"></s></p></div>`,
  1912,
  -214,
  338,
);
const LETTER =
  '“Hi Ana, 200 more lamps are on their way. The first two must have gone down well.”';
const turnTag = appendBoardElement('tick turn', '', 1746, -23);
const ROWS = [
  ['New order', [['good', 0, 0]], '0.03s'],
  [
    'Check stock',
    [
      ['fail', 0, 0.3],
      ['good', 0.5, 0.5],
    ],
    '1.8s',
  ],
  ['Approve order', [['wait', 0.6, 99.4]], 'waited 74h 04m'],
  ['Pack each item', [['good', 99.7, 99.7]], '6.4s'],
  ...['0.52s', '0.48s', '0.55s', '0.51s', '0.49s'].map((d, i) => [
    'Print label · item ' + (i + 1),
    [['good', 99.7, 99.7]],
    d,
  ]),
];
const runPanel = appendBoardElement(
  'panel run',
  `<header><small>Ship an order <code>01a9…c41e</code></small><h3>Succeeded</h3><code class="meta"><b>12s</b> of work &nbsp;<b>74h 04m</b> waiting for Sam &nbsp;webhook &nbsp;version <b>v1</b></code></header><div class="tabs"><b>Timeline</b><span>Diagram</span><span>Events</span><span>Input &amp; output</span></div><div class="axis"><span>0</span>${[24, 48, 72].map((h) => `<span style="left:${(h / 74.09) * 100}%">${h}h 00m</span>`).join('')}</div>${ROWS.map((r) => `<div class="row"><b>${r[0]}</b><div class="track">${r[1].map((s) => `<i class="seg ${s[0]}" style="left:${s[1]}%;width:${s[2] - s[1]}%"></i>`).join('')}<code style="${r[1][0][1] > 50 || r[1].at(-1)[2] > 50 ? 'right:' + (100 - r[1].at(-1)[2]) + '%' : 'left:' + (r[1].at(-1)[2] + 1.5) + '%'}">${r[2]}</code></div></div>`).join('')}<div class="pager"><code>1–50 of 211</code><span class="btn">Previous</span><span class="btn">Next</span></div>`,
  RUN_PANEL_X,
  -206,
  800,
);
const iterationCard = cards[7].querySelector('.mini');
// when each of the two hundred comes out of the step: the same sums as leg() in orb.vert
const itemFinishTime = (i) =>
  (i > 191
    ? 1.62 + 0.1 * ((i * 0.618034) % 1)
    : 0.95 + 0.5 * ((i * 0.618034) % 1)) + 0.42;
const RUN_LANES = [
  [
    'Ship an order',
    38,
    [
      [6, 'good'],
      [17, 'good'],
      [26, 'good'],
      [41, 'good'],
      [55, 'good'],
      [63, 'good'],
      [78, 'warn'],
    ],
  ],
  [
    'Hourly stock sync',
    24,
    [
      [8, 'good'],
      [24, 'good'],
      [40, 'good'],
      [56, 'good'],
      [72, 'good'],
      [86, 'good'],
      [94, 'live'],
    ],
  ],
  [
    'Supplier reminders',
    6,
    [
      [31, 'good'],
      [66, 'good'],
    ],
  ],
  [
    'Route partner webhooks',
    21,
    [
      [12, 'good'],
      [19, 'good'],
      [37, 'fail'],
      [39, 'good'],
      [60, 'good'],
      [80, 'good'],
      [94, 'live'],
    ],
  ],
  [
    'Warehouse restock',
    3,
    [
      [48, 'good'],
      [70, 'wait'],
    ],
  ],
];
const runList = appendBoardElement(
  'panel loom',
  `<h3>Northwind Ops</h3><code class="counts">${statusMark('live')}<b>2</b> running ${statusMark('wait')}<b>1</b> waiting ${statusMark('warn')}<b>1</b> needs you</code><div class="lanes">${RUN_LANES.map((r) => `<div class="lane"><span>${r[0]} <code>${r[1]}</code></span><div>${r[2].map((m) => `<i class="run ${m[1]}" style="left:${m[0]}%"></i>`).join('')}</div></div>`).join('')}<div class="axis"><span>1h ago</span><span>40m ago</span><span>20m ago</span><span>now</span></div></div>`,
  RUN_LIST_X,
  -206,
  870,
);
const RUNNING = [1, 3],
  over = svg.cloneNode(false);
board.append(over);
const runListWires = RUN_LANES.map(() => {
    const p = line('', 'into');
    over.append(p);
    return p;
  }),
  stream = RUNNING.map(() => {
    const p = line('', 'into stream');
    over.append(p);
    return p;
  });
const notice = appendBoardElement(
  'lens notice',
  `${statusMark('warn')}<div><b>Pertexo can’t tell whether Create shipment finished</b><p>It lost contact while Create shipment was running. Check the service that step talks to before replaying, so its action isn’t repeated.</p></div>`,
  RUN_LIST_X + 252,
  96,
  440,
);
const savedLabels = [0, 1].map((i) =>
  appendBoardElement(
    'saved',
    `${statusMark('good')} saved`,
    workflowCards[i].x + CARD_WIDTH - 66,
    CARD_HEIGHT + 8,
  ),
);
const retryCounter = appendBoardElement(
  'tick',
  '',
  workflowCards[1].x - 54,
  -26,
);
const runawayArtwork = createRunawayArtwork();

export {
  LETTER,
  RUNNING,
  WISH,
  agentOutput,
  approvalPanel,
  assistantPanel,
  cards,
  dayCounter,
  editorToolbar,
  icons,
  itemCounter,
  itemFinishTime,
  iterationCard,
  notice,
  orderUpdates,
  picks,
  quiet,
  retryCounter,
  retryPanel,
  route,
  runList,
  runListWires,
  runPanel,
  runawayArtwork,
  savedLabels,
  stream,
  toolResult,
  tools,
  turnTag,
  typeText,
  wires,
};
