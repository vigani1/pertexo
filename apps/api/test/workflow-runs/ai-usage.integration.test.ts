import {
  apiTokenCreateResponseSchema,
  workflowRunResponseSchema,
} from '@pertexo/contracts';
import { invocationKey } from '@pertexo/workflow-engine/server';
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
    const api = useBetterAuthRealApi('run_ai_usage', {
      automationTokens: true,
    });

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
      const { id: runId, workflowVersionId } = started.json<{
        run: { id: string; workflowVersionId: string };
      }>().run;
      const nodeId = randomUUID();
      const childKey = invocationKey({
        workflowVersionId,
        nodeId: '\u0000agent:fixture:1:tool:1',
      });
      await api.database().query(
        `
      insert into app.node_runs (id, workspace_id, workflow_run_id, node_id, invocation_key, status, side_effect_class)
      values ($1, $2, $3, 'model', 'test-model-invocation', 'succeeded', 'safe'),
             (gen_random_uuid(), $2, $3, 'agent', $4, 'succeeded', 'safe')
    `,
        [nodeId, workspaceId, runId, childKey],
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
      expect(
        nodes.find(({ invocationKey }) => invocationKey === childKey),
      ).toMatchObject({ agentChild: true });
      expect(detail.payload).not.toContain('provider-diagnostics-name');

      const issued = await api.send('POST', `${root}/api-tokens`, {
        browser,
        headers: { 'idempotency-key': randomUUID() },
        payload: { name: 'Run reader', scopes: ['run:read'] },
      });
      expect(issued.statusCode).toBe(201);
      const token = apiTokenCreateResponseSchema.parse(issued.json());
      if (token.replayed) throw new Error('First token creation was replayed');
      const scoped = await api.send('GET', `${root}/runs/${runId}`, {
        headers: { authorization: `Bearer ${token.secret}` },
      });
      expect(scoped.statusCode).toBe(200);
      const scopedNodes = workflowRunResponseSchema.parse(scoped.json()).nodes;
      expect(scopedNodes.map(({ id }) => id)).toEqual(
        nodes.map(({ id }) => id),
      );
      for (const node of scopedNodes) {
        expect(node).not.toHaveProperty('aiUsage');
        expect(node).not.toHaveProperty('agentChild');
      }

      const outsider = (await createPreviewBoundary(api)).browser;
      const privateRun = await api.send('GET', `${root}/runs/${runId}`, {
        browser: outsider,
      });
      expect(privateRun.statusCode, privateRun.payload).toBe(404);
    });
  },
);
