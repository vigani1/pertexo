import {
  createUserFixture,
  createWorkspaceFixture,
} from '../../test/support/fixtures/identity';
import type { Page } from '../support/fixtures';
import { workflowListBody } from '../workflows/list-support';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const workspaceId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const workflowId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
export const runId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
export const failedRunId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const versionId = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const timestamp = '2026-09-21T10:00:00.000Z';

export async function installRoutes(page: Page, localDay = '2026-09-21') {
  await page.clock.setFixedTime(new Date(timestamp));
  const workflowQueries: string[] = [];
  const runQueries: URLSearchParams[] = [];
  const statisticsQueries: URLSearchParams[] = [];
  const dayQueries: URLSearchParams[] = [];
  await page.route(
    `**/v1/workspaces/${workspaceId}/run-statistics?**`,
    async (route) => {
      const query = new URL(route.request().url()).searchParams;
      statisticsQueries.push(query);
      await route.fulfill({
        json: statistics(
          query.get('window'),
          query.get('breakdown') === 'workflow',
        ),
      });
    },
  );
  await page.route(`**/v1/workspaces/${workspaceId}/run-days?**`, (route) => {
    dayQueries.push(new URL(route.request().url()).searchParams);
    return route.fulfill({
      json: {
        items: [{ day: localDay, runs: 39, failed: 1, finished: 38 }],
      },
    });
  });
  await page.route('**/v1/users/me', (route) =>
    route.fulfill({
      json: createUserFixture({
        id: userId,
        email: 'owner@example.test',
        displayName: 'Workspace Owner',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    }),
  );
  await page.route('**/v1/workspaces?**', (route) =>
    route.fulfill({
      json: {
        items: [
          createWorkspaceFixture({
            id: workspaceId,
            capabilities: ['workspace:read', 'workflow:read', 'run:read'],
            createdAt: timestamp,
            updatedAt: timestamp,
          }),
        ],
        nextCursor: null,
      },
    }),
  );
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows?**`,
    async (route) => {
      const url = new URL(route.request().url());
      workflowQueries.push(url.search);
      await route.fulfill({
        json: workflowListBody(route.request().url(), [
          {
            id: workflowId,
            workspaceId,
            name: 'Daily intake',
            nameRevision: 1,
            lifecycleStatus: 'active',
            lifecycleRevision: 1,
            activationStatus: 'inactive',
            webhookSetupRequired: false,
            publishedVersionId: versionId,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ]),
      });
    },
  );
  await page.route(`**/v1/workspaces/${workspaceId}/runs?**`, async (route) => {
    const query = new URL(route.request().url()).searchParams;
    runQueries.push(query);
    const status = query.get('status');
    const items = [];
    if (status === 'failed') items.push(run(failedRunId, 'failed'));
    else if (status === null) items.push(run(runId, 'succeeded'));
    await route.fulfill({ json: { items, nextCursor: null } });
  });
  for (const [id, status] of [
    [runId, 'succeeded'],
    [failedRunId, 'failed'],
  ] as const) {
    await page.route(`**/v1/workspaces/${workspaceId}/runs/${id}`, (route) =>
      route.fulfill({ json: { run: run(id, status), nodes: [] } }),
    );
    await page.route(
      `**/v1/workspaces/${workspaceId}/runs/${id}/events`,
      (route) => route.fulfill({ contentType: 'text/event-stream', body: '' }),
    );
  }
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows/${workflowId}`,
    (route) =>
      route.fulfill({
        json: {
          workflow: {
            id: workflowId,
            workspaceId,
            name: 'Daily intake',
            nameRevision: 1,
            lifecycleStatus: 'active',
            lifecycleRevision: 1,
            activationStatus: 'inactive',
            webhookSetupRequired: false,
            publishedVersionId: versionId,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        },
      }),
  );
  // Needs you also lists requests waiting on this person: none here.
  await page.route(
    `**/v1/workspaces/${workspaceId}/pending-tasks?**`,
    (route) =>
      route.fulfill({ json: { items: [], nextCursor: null, pendingCount: 0 } }),
  );
  // The navigation fixture retains run summaries, but no source graphs.
  for (const resource of [
    'draft{,?include=graphDigest}',
    'versions?**',
    `versions/${versionId}`,
  ])
    await page.route(
      `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/${resource}`,
      (route) =>
        route.fulfill({
          status: 404,
          contentType: 'application/problem+json',
          json: {
            type: 'urn:pertexo:problem:resource.not_found',
            title: 'Source not retained',
            status: 404,
            code: 'resource.not_found',
            requestId: 'overview-source-not-retained',
          },
        }),
    );
  return { workflowQueries, runQueries, statisticsQueries, dayQueries };
}

/** A run-statistics snapshot: one running run and two finished in the window. */
export function statistics(duration: string | null, breakdown: boolean) {
  const byStatus = {
    queued: 0,
    running: 1,
    waiting: 0,
    succeeded: 1,
    failed: 1,
    canceled: 0,
    timed_out: 0,
    outcome_unknown: 0,
  };
  return {
    asOf: '2026-09-21T10:00:00.000000Z',
    current: { queued: 0, running: 1, waiting: 0 },
    window: {
      duration: duration ?? '24h',
      createdAtFrom: '2026-09-20T10:00:00.000000Z',
      createdAtBefore: '2026-09-21T10:00:00.000000Z',
      total: 3,
      byStatus,
    },
    workflows: breakdown
      ? {
          items: [
            { workflowId, workflowName: 'Daily intake', total: 3, byStatus },
          ],
          truncated: false,
        }
      : null,
  };
}

function run(id: string, status: 'failed' | 'succeeded') {
  return {
    id,
    workspaceId,
    workflowId,
    workflowVersionId: versionId,
    workflowName: 'Daily intake',
    status,
    triggerType: 'manual',
    createdAt: timestamp,
    updatedAt: timestamp,
    startedAt: timestamp,
    completedAt: timestamp,
    deadlineAt: null,
    cancelRequestedAt: null,
  };
}
