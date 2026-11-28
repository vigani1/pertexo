import { afterAll, afterEach, beforeAll } from 'vitest';
import {
  workflowMoveReviewRequestSchema,
  type ConnectionSharing,
} from '@pertexo/contracts';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw/http';
import { isCommonAssetRequest } from 'msw/utils/is-common-asset-request';
import { guardedFetch, isLoopbackUrl, nativeFetch } from './fetch-guard';
import { unpausedWorkflowSettings } from './fixtures/auto-pause';
import { defaultConcurrencySettings } from './fixtures/concurrency';

export const mockServer = setupServer(
  http.get('http://pertexo.test/v1/auth/account-security/sessions', () =>
    HttpResponse.json({ items: [] }),
  ),
  http.get('http://pertexo.test/v1/node-definitions', async () => {
    const { browserDefinitions, browserConnectionDefinitions } =
      await import('./fixtures/node-catalog');
    return HttpResponse.json({
      items: browserDefinitions(),
      connections: browserConnectionDefinitions,
    });
  }),
  http.get('http://pertexo.test/v1/integrations', () =>
    HttpResponse.json({ items: [] }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/connections/:connectionId/sharing',
    ({ params }) =>
      HttpResponse.json({
        connectionId: String(params.connectionId),
        mode: 'workspace',
        revision: 1,
        members: [],
      } satisfies ConnectionSharing),
  ),
  http.post(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflow-folders/review-move',
    async ({ request }) => {
      const body = workflowMoveReviewRequestSchema.parse(await request.json());
      const ids = body.kind === 'folder' ? [body.folderId] : body.workflowIds;
      return HttpResponse.json({
        items: ids.map((id) => ({
          id,
          requiresReview: false,
          token: 'a'.repeat(64),
          removedRestrictions: [],
        })),
      });
    },
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/presence',
    () => HttpResponse.json({ people: [] }),
  ),
  http.put(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/presence/:tabId',
    () => HttpResponse.json({ accepted: true }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/publication-review',
    () => HttpResponse.json({ required: false, request: null }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/draft/test-suites',
    () =>
      HttpResponse.json({
        current: {
          signature: '0'.repeat(64),
          draftRevision: 1,
          variableSetRevision: null,
          samples: [],
          cases: [],
        },
        latestSavedCaseSuite: null,
        items: [],
      }),
  ),
  http.get('http://pertexo.test/v1/workspaces/:workspaceId/notifications', () =>
    HttpResponse.json({ items: [], nextCursor: null, revision: '0' }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/notifications/summary',
    () => HttpResponse.json({ unreadCount: 0, revision: '0' }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/notifications/events',
    () =>
      new HttpResponse(
        new ReadableStream({
          start(controller) {
            controller.enqueue(
              new TextEncoder().encode(
                'event: inbox.ready\ndata: {"revision":null}\n\n',
              ),
            );
          },
        }),
        { headers: { 'content-type': 'text/event-stream' } },
      ),
  ),
  http.get('http://pertexo.test/v1/workspaces/:workspaceId/pending-tasks', () =>
    HttpResponse.json({ items: [], nextCursor: null, pendingCount: 0 }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/pending-tasks/audience',
    () => HttpResponse.json({ items: [], nextCursor: null }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/error-workflow',
    () => HttpResponse.json({ targetWorkflowId: null, revision: 1 }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/error-workflow/targets',
    () => HttpResponse.json({ items: [], nextCursor: null }),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/concurrency',
    () => HttpResponse.json(defaultConcurrencySettings),
  ),
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflows/:workflowId/auto-pause',
    () => HttpResponse.json(unpausedWorkflowSettings),
  ),
  http.get('http://pertexo.test/v1/workspaces/:workspaceId/auto-pause', () =>
    HttpResponse.json({ threshold: 10, revision: 1 }),
  ),
  // Every workflow list reads its folders and tags; most tests have none.
  http.get(
    'http://pertexo.test/v1/workspaces/:workspaceId/workflow-folders',
    () => HttpResponse.json({ items: [] }),
  ),
  http.get('http://pertexo.test/v1/workspaces/:workspaceId/workflow-tags', () =>
    HttpResponse.json({ items: [], nextCursor: null }),
  ),
  // The canvas reads each workflow's newest run; most tests have no history.
  http.get('http://pertexo.test/v1/workspaces/:workspaceId/runs', () =>
    HttpResponse.json({ items: [], nextCursor: null }),
  ),
  // MSW's unhandled-frame policy skips static assets. Keep those offline too.
  http.all(
    ({ request }) =>
      isCommonAssetRequest(request) && !isLoopbackUrl(request.url),
    () => HttpResponse.error(),
  ),
);

// Each isolated test file owns its server and restores handlers after every test.
beforeAll(() => {
  // MSW 3 intercepts Node fetch at the dispatcher. The guard would reject
  // requests before they reach it, so MSW owns network access while listening.
  globalThis.fetch = nativeFetch;
  mockServer.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  mockServer.resetHandlers();
});
afterAll(() => {
  mockServer.close();
  globalThis.fetch = guardedFetch;
});
