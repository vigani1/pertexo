import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  betterAuthIntegrationEnabled,
  useBetterAuthRealApi,
} from '../support/better-auth/real-api.support.js';
import { createPreviewBoundary } from '../node-testing/preview-boundary.fixture.js';

describe.runIf(betterAuthIntegrationEnabled)('daily run counts', () => {
  const api = useBetterAuthRealApi('daily_run_counts');

  it('returns the complete finished count alongside total runs for the local day', async () => {
    const { root, browser, workspaceId, workflowId } =
      await createPreviewBoundary(api);
    const db = await api.database().connect();
    try {
      await db.query('begin');
      await db.query("select set_config('app.workspace_id',$1,true)", [
        workspaceId,
      ]);
      for (const status of ['queued', 'succeeded', 'failed'])
        await db.query(
          `insert into app.workflow_runs
           (id,workspace_id,workflow_id,workflow_version_id,trigger_type,status,created_at)
           values($1,$2,$3,$4,'manual',$5,'2026-10-27T03:59:59Z')`,
          [randomUUID(), workspaceId, workflowId, randomUUID(), status],
        );
      await db.query('commit');
    } finally {
      db.release();
    }
    const query =
      'from=2026-10-26&before=2026-10-27&timeZone=America%2FNew_York';
    const response = await api.send('GET', `${root}/run-days?${query}`, {
      browser,
    });
    expect(response.statusCode, response.payload).toBe(200);
    expect(response.json()).toEqual({
      items: [{ day: '2026-10-26', runs: 3, failed: 1, finished: 2 }],
    });
  });

  it('returns an empty workspace calendar and refuses invalid or unauthorized requests', async () => {
    const { root, browser } = await createPreviewBoundary(api);
    const range =
      'from=2026-10-26&before=2026-11-01&timeZone=Europe%2FBelgrade';
    const visible = await api.send('GET', `${root}/run-days?${range}`, {
      browser,
    });
    expect(visible.statusCode, visible.payload).toBe(200);
    expect(visible.json()).toEqual({ items: [] });

    for (const query of [
      range.replace('2026-10-26', '2026-01-01'),
      range.replace('2026-10-26', '2026-11-01'),
      range.replace('Europe%2FBelgrade', 'Mars%2FOlympus'),
      range.replace('Europe%2FBelgrade', 'CST'),
    ]) {
      const invalid = await api.send('GET', `${root}/run-days?${query}`, {
        browser,
      });
      expect(invalid.statusCode, invalid.payload).toBe(400);
      expect(invalid.json()).toMatchObject({ code: 'request.invalid' });
    }

    const signedOut = await api.send('GET', `${root}/run-days?${range}`);
    expect(signedOut.statusCode, signedOut.payload).toBe(401);
  });
});
