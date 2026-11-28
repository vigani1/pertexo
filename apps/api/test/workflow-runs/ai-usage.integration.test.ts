import { workflowRunResponseSchema } from '@pertexo/contracts';
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  betterAuthIntegrationEnabled,
  useBetterAuthRealApi,
} from '../support/better-auth/real-api.support.js';
import { createPreviewBoundary } from '../node-testing/preview-boundary.fixture.js';

describe.runIf(betterAuthIntegrationEnabled)(
  'AI diagnostics in a run read',
  () => {
    const api = useBetterAuthRealApi('run_ai_usage');

    it('returns token totals without raw diagnostics to a session with run access', async () => {
      const { browser, root, draft, workflowId, workspaceId, save } =
        await createPreviewBoundary(api);
      await save();
      const saved = await api.send('GET', draft, { browser });
      const published = await api.send(
        'POST',
        `${root}/workflows/${workflowId}/publish`,
        {
          browser,
          headers: {
            'idempotency-key': randomUUID(),
            'if-match': String(saved.headers.etag),
          },
        },
      );
      expect(published.statusCode, published.payload).toBe(200);
      const started = await api.send(
        'POST',
        `${root}/workflows/${workflowId}/runs`,
        {
          browser,
          headers: { 'idempotency-key': randomUUID() },
          payload: {},
        },
      );
      expect(started.statusCode, started.payload).toBe(202);
      const runId = started.json<{ run: { id: string } }>().run.id;
      const nodeId = randomUUID();
      await api.database().query(
        `
      insert into app.node_runs (id, workspace_id, workflow_run_id, node_id, invocation_key, status, side_effect_class)
      values ($1, $2, $3, 'model', 'test-model-invocation', 'succeeded', 'safe')
    `,
        [nodeId, workspaceId, runId],
      );
      await api.database().query(
        `
      insert into app.node_attempts (id, workspace_id, node_run_id, attempt_number, status, side_effect_class, diagnostics)
      values (gen_random_uuid(), $1, $2, 1, 'succeeded', 'safe', $3)
    `,
        [
          workspaceId,
          nodeId,
          {
            kind: 'model_usage',
            modelUsage: {
              kind: 'complete',
              model: 'provider-diagnostics-name',
              inputTokens: 48,
              outputTokens: 5,
            },
          },
        ],
      );
      const detail = await api.send('GET', `${root}/runs/${runId}`, {
        browser,
      });
      expect(detail.statusCode, detail.payload).toBe(200);
      const { nodes } = workflowRunResponseSchema.parse(detail.json());
      expect(nodes.find(({ nodeId }) => nodeId === 'model')?.aiUsage).toEqual({
        kind: 'model',
        tokens: 53,
      });
      expect(detail.payload).not.toContain('provider-diagnostics-name');

      const outsider = (await createPreviewBoundary(api)).browser;
      const privateRun = await api.send('GET', `${root}/runs/${runId}`, {
        browser: outsider,
      });
      expect(privateRun.statusCode, privateRun.payload).toBe(404);
    });
  },
);
