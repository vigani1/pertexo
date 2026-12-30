import { viewport } from '../camera/viewport.js';

// what it might have picked: name, icon, the picker's own words, then where each floats (x, y, z), and the same for a phone. It only looks at some of them.
const STEP_CHOICES = [
  [
    [
      'Schedule',
      'calendar-clock',
      'Start on a repeating timetable',
      [300, -176, -90],
      [-6, -176, -20],
    ],
    [
      'Form',
      'list-checks',
      'Start when someone submits a form',
      [-96, -150, 30],
      [-104, -268, -60],
    ],
    [
      'Database Row',
      'database',
      'Start a run for each new or updated PostgreSQL row',
      [-330, -60, -260],
      [96, -352, -240],
    ],
    [
      'HTTP Polling',
      'globe',
      'Start a run for each new item in a JSON feed',
      [-250, 120, -130],
      [-120, 106, -90],
    ],
    [
      'Manual start',
      'hand',
      'Start when someone runs it by hand',
      [120, 146, 40],
      [60, 204, -40],
    ],
    [
      'When a workflow fails',
      'octagon-x',
      'Receive a safe summary after another workflow fails',
      [430, 96, -220],
      [-80, 310, -240],
    ],
  ],
  [
    [
      'Condition',
      'git-branch',
      'Send the run down the true or false branch',
      [1012, -90, 16],
      [1010, -90, 16],
    ],
    [
      'Switch',
      'split',
      'Route the run to one of several cases',
      [1030, -156, -54],
      [1020, -156, -54],
    ],
    [
      'Parallel',
      'git-fork',
      'Run several branches at the same time',
      [1048, -222, -124],
      [1030, -222, -124],
    ],
  ],
];
const CHOICE_HIGHLIGHTS = [
    [
      [12.82, 13.3],
      [13.3, 13.72],
    ],
    [
      [30.88, 31.28],
      [31.28, 31.62],
      [31.62, 32],
    ],
  ],
  CHOICE_WIDTH = 248;
const choicePosition = (k, i) => STEP_CHOICES[k][i][viewport.portrait ? 4 : 3];

export { CHOICE_HIGHLIGHTS, CHOICE_WIDTH, STEP_CHOICES, choicePosition };
