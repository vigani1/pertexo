type RunStatus = 'good' | 'warn' | 'fail' | 'wait' | 'live';

/** One workflow's runs over the last hour. */
interface RunLane {
  readonly workflow: string;
  readonly runCount: number;
  /** How far along the hour each one is, in percent, and how it went. */
  readonly runs: readonly (readonly [place: number, status: RunStatus])[];
}

export const RUN_LANES: readonly RunLane[] = [
  {
    workflow: 'Ship an order',
    runCount: 38,
    runs: [
      [6, 'good'],
      [17, 'good'],
      [26, 'good'],
      [41, 'good'],
      [55, 'good'],
      [63, 'good'],
      [78, 'warn'],
    ],
  },
  {
    workflow: 'Hourly stock sync',
    runCount: 24,
    runs: [
      [8, 'good'],
      [24, 'good'],
      [40, 'good'],
      [56, 'good'],
      [72, 'good'],
      [86, 'good'],
      [94, 'live'],
    ],
  },
  {
    workflow: 'Supplier reminders',
    runCount: 6,
    runs: [
      [31, 'good'],
      [66, 'good'],
    ],
  },
  {
    workflow: 'Route partner webhooks',
    runCount: 21,
    runs: [
      [12, 'good'],
      [19, 'good'],
      [37, 'fail'],
      [39, 'good'],
      [60, 'good'],
      [80, 'good'],
      [94, 'live'],
    ],
  },
  {
    workflow: 'Warehouse restock',
    runCount: 3,
    runs: [
      [48, 'good'],
      [70, 'wait'],
    ],
  },
];

export const isRunning = ({ runs }: RunLane) =>
  runs.some(([, status]) => status === 'live');
