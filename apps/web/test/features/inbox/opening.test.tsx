import { HttpResponse, http } from 'msw/http';
import { expect, it } from 'vitest';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import {
  api,
  importId,
  inboxApi,
  thread,
  workspace,
  workspaceId,
} from './page/fixture';

it.each([
  [
    'approvals when one waits',
    { unread: true, waiting: 1 },
    `/w/${workspaceId}/requests`,
  ],
  [
    'notices when only they are unread',
    { unread: true, waiting: 0 },
    `/w/${workspaceId}/inbox`,
  ],
  [
    'approvals when nothing waits at all',
    { unread: false, waiting: 0 },
    `/w/${workspaceId}/requests`,
  ],
])('opens the Inbox on %s', async (_, { unread, waiting }, path) => {
  inboxApi({ threads: [thread(importId, { unread })], revision: '7' });
  mockServer.use(
    http.get('http://pertexo.test/v1/workspaces', () =>
      HttpResponse.json({
        items: [workspace(['notification:read', 'run:read'])],
        nextCursor: null,
      }),
    ),
    http.get(`${api}/pending-tasks`, () =>
      HttpResponse.json({ items: [], nextCursor: null, pendingCount: waiting }),
    ),
  );
  const { router } = await renderLoadedApp(`/w/${workspaceId}/inbox`);
  expect(router.state.location.pathname).toBe(path);
});
