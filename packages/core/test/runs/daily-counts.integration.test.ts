import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import {
  afterAllFixture3,
  beforeAllFixture1,
  beforeEachFixture2,
  busyWorkspace,
  elsewhere,
  inWorkspace,
  intake,
  person,
  quietWorkspace,
  runs,
  sync,
} from './runs-statistics.fixture.js';

beforeAll(beforeAllFixture1);
beforeEach(beforeEachFixture2);
afterAll(afterAllFixture3);

it('counts ordinary runs and failures by local creation day across a daylight-saving transition', async () => {
  await addRun(busyWorkspace, intake, {
    status: 'failed',
    createdAt: '2026-03-08T04:59:59Z',
  });
  await addRun(busyWorkspace, intake, {
    status: 'succeeded',
    createdAt: '2026-03-08T05:00:00Z',
  });
  await addRun(busyWorkspace, sync, {
    status: 'failed',
    createdAt: '2026-03-09T03:59:59Z',
  });
  await addRun(busyWorkspace, intake, {
    status: 'failed',
    createdAt: '2026-03-08T18:00:00Z',
    triggerType: 'test',
  });
  await addRun(busyWorkspace, intake, {
    status: 'failed',
    createdAt: '2026-03-09T04:00:00Z',
  });
  await addRun(quietWorkspace, elsewhere, {
    status: 'failed',
    createdAt: '2026-03-08T07:00:00Z',
  });

  await addRun(busyWorkspace, intake, {
    status: 'queued',
    createdAt: '2026-03-08T20:00:00Z',
  });

  const range = {
    actorId: person,
    workspaceId: busyWorkspace,
    from: '2026-03-07',
    before: '2026-03-09',
    timeZone: 'America/New_York',
  };
  await expect(runs.dailyCounts(range)).resolves.toEqual({
    items: [
      { day: '2026-03-07', runs: 1, failed: 1, finished: 1 },
      { day: '2026-03-08', runs: 3, failed: 1, finished: 2 },
    ],
  });
  await expect(
    runs.dailyCounts({ ...range, workflowId: intake }),
  ).resolves.toEqual({
    items: [
      { day: '2026-03-07', runs: 1, failed: 1, finished: 1 },
      { day: '2026-03-08', runs: 2, failed: 0, finished: 1 },
    ],
  });
  const ranking = await runs.usageTrends({
    actorId: person,
    workspaceId: busyWorkspace,
    period: '30d',
    timeZone: range.timeZone,
    range: { from: '2026-03-08', before: '2026-03-09' },
    includeWorkflowNames: true,
  });
  expect(ranking.days).toMatchObject([{ day: '2026-03-08', total: 3 }]);
  expect(ranking.busiest).toMatchObject([
    { workflowId: intake, runs: 2 },
    { workflowId: sync, runs: 1 },
  ]);
  await expect(
    runs.dailyCounts({ ...range, actorId: randomUUID() }),
  ).resolves.toEqual({ items: [] });
});

it('includes both occurrences of midnight in the Usage chart and failed-run drill-down', async () => {
  for (const createdAt of [
    '2026-10-24T23:59:59Z',
    '2026-10-25T00:30:00Z',
    '2026-10-25T01:30:00Z',
    '2026-10-26T00:59:59Z',
    '2026-10-26T01:00:00Z',
  ])
    await addRun(busyWorkspace, intake, { status: 'failed', createdAt });

  const scope = { actorId: person, workspaceId: busyWorkspace };
  const chart = await runs.usageTrends({
    ...scope,
    period: '30d',
    timeZone: 'Atlantic/Azores',
    range: { from: '2026-10-25', before: '2026-10-26' },
    includeWorkflowNames: true,
  });
  expect(chart.days).toMatchObject([
    { day: '2026-10-25', total: 3, byStatus: { failed: 3 } },
  ]);
  expect(chart.mostFailures).toMatchObject([
    { workflowId: intake, failures: 3 },
  ]);
  expect(chart.from).toBe('2026-10-25T00:00:00.000000Z');
  expect(chart.before).toBe('2026-10-26T01:00:00.000000Z');
  const drillDown = await runs.list({
    ...scope,
    workflowId: intake,
    status: 'failed',
    createdAtFrom: chart.from,
    createdAtBefore: chart.before,
    limit: 10,
  });
  expect(drillDown.items).toHaveLength(3);
});

async function addRun(
  workspaceId: string,
  workflowId: string,
  {
    status,
    createdAt,
    triggerType = 'api',
  }: Readonly<{
    status: 'failed' | 'succeeded' | 'queued';
    createdAt: string;
    triggerType?: 'api' | 'test';
  }>,
) {
  const inserted = await inWorkspace('api', workspaceId, {
    text: `insert into app.workflow_runs
      (id, workspace_id, workflow_id, workflow_version_id, trigger_type, status, created_at, updated_at)
      select gen_random_uuid(), $1, $2, id, $5, $3, $4, $4
      from app.workflow_versions where workspace_id = $1 and workflow_id = $2
      returning trigger_type`,
    values: [workspaceId, workflowId, status, createdAt, triggerType],
  });
  expect(inserted.rows).toEqual([{ trigger_type: triggerType }]);
}
