import { NotificationsProvider } from '@/components/ui/toast';
import { useConnectionSharingEditor } from '@/features/connections/data/sharing.mutations';
import { discoveryHandlers } from '../workflows/list/fixtures';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw/http';
import { expect, it, vi } from 'vitest';
import type { ConnectionSharing } from '@pertexo/contracts';
import { ConnectionSharingPanel } from '@/features/connections/components/connection-sharing';
import { createApiClient } from '@/lib/api/client';
import { mockServer } from '../../support/mock-server';
import { testFetch } from '../../support/render-app';
const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  workspaceId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  connectionId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const api = `http://pertexo.test/v1/workspaces/${workspaceId}`;
function setup() {
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const apiClient = createApiClient({
    fetch: testFetch,
    readCsrfToken: () => 'csrf-token-1234567890',
  });
  let current: ConnectionSharing = {
    connectionId,
    mode: 'workspace',
    revision: 1,
    members: [],
  };
  mockServer.use(
    ...discoveryHandlers(),
    http.get(`${api}/connections/${connectionId}/sharing`, () =>
      HttpResponse.json(current),
    ),
    http.get(`${api}/resource-sharing-principals`, () =>
      HttpResponse.json({
        items: [
          {
            kind: 'member',
            userId,
            label: 'Jane',
            email: 'jane@example.test',
            role: 'builder',
          },
          {
            kind: 'member',
            userId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
            label: 'Vic',
            email: 'vic@example.test',
            role: 'viewer',
          },
        ],
        nextCursor: null,
      }),
    ),
  );
  function SharingHarness() {
    const scope = { apiClient, userId, workspaceId };
    const editor = useConnectionSharingEditor(scope, connectionId);
    return (
      <ConnectionSharingPanel scope={scope} editor={editor} onDone={done} />
    );
  }
  const done = vi.fn();
  render(
    <QueryClientProvider client={cache}>
      <NotificationsProvider>
        <SharingHarness />
      </NotificationsProvider>
    </QueryClientProvider>,
  );
  return {
    cache,
    done,
    update: (next: ConnectionSharing) => {
      current = next;
    },
  };
}
it('adds chosen people, says viewers can’t use it, and sends only the chosen people with the current sharing revision', async () => {
  const saved: unknown[] = [];
  const f = setup();
  mockServer.use(
    http.post(
      `${api}/connections/${connectionId}/sharing`,
      async ({ request }) => {
        const body: unknown = await request.json();
        saved.push(body);
        const result: ConnectionSharing = {
          connectionId,
          mode: 'restricted',
          revision: 2,
          members: [{ userId, label: 'Jane', active: true }],
        };
        f.update(result);
        return HttpResponse.json({ ...result, replayed: false });
      },
    ),
  );
  const event = userEvent.setup();
  // Nothing to save until something changes.
  expect(await screen.findByRole('button', { name: 'Save' })).toBeDisabled();
  await event.click(
    screen.getByRole('radio', { name: /Only people you choose/ }),
  );
  await event.click(await screen.findByRole('button', { name: 'Add Jane' }));
  expect(screen.getByText('Viewers can’t use connections')).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'Add Vic' }),
  ).not.toBeInTheDocument();
  await event.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => {
    expect(saved).toEqual([
      { mode: 'restricted', expectedSharingRevision: 1, userIds: [userId] },
    ]);
  });
});
it('keeps unsaved members on refetch and offers an explicit reload after a conflict', async () => {
  const f = setup(),
    event = userEvent.setup();
  await event.click(
    await screen.findByRole('radio', { name: /Only people you choose/ }),
  );
  await event.click(await screen.findByRole('button', { name: 'Add Jane' }));
  f.update({ connectionId, mode: 'workspace', revision: 2, members: [] });
  await act(async () => {
    await f.cache.refetchQueries({
      predicate: (query) => query.queryKey.includes('sharing'),
    });
  });
  await screen.findByText(/Someone changed who can use this connection/);
  expect(screen.getByRole('button', { name: 'Remove Jane' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  await event.click(
    screen.getByRole('button', { name: 'Discard edits and reload' }),
  );
  await waitFor(() => {
    expect(
      screen.queryByRole('button', { name: 'Remove Jane' }),
    ).not.toBeInTheDocument();
  });
  await event.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(f.done).toHaveBeenCalledOnce();
});
it.each([false, true])(
  'loads a refused sharing revision and resubmits retained people only after review (read fails: %s)',
  async (failRead) => {
    const f = setup();
    const bodies: unknown[] = [];
    let readFailed = false;
    if (failRead)
      mockServer.use(
        http.get(`${api}/connections/${connectionId}/sharing`, () => {
          if (bodies.length === 0)
            return HttpResponse.json({
              connectionId,
              mode: 'workspace',
              revision: 1,
              members: [],
            });
          if (!readFailed) {
            readFailed = true;
            return HttpResponse.json(
              {
                type: 'about:blank',
                title: 'Sharing unavailable',
                status: 503,
                code: 'internal.unexpected',
                requestId: 'sharing-read-failed',
              },
              {
                status: 503,
                headers: { 'content-type': 'application/problem+json' },
              },
            );
          }
          return HttpResponse.json({
            connectionId,
            mode: 'workspace',
            revision: 2,
            members: [],
          });
        }),
      );
    mockServer.use(
      http.post(
        `${api}/connections/${connectionId}/sharing`,
        async ({ request }) => {
          bodies.push(await request.json());
          if (bodies.length === 1) {
            f.update({
              connectionId,
              mode: 'workspace',
              revision: 2,
              members: [],
            });
            return HttpResponse.json(
              {
                type: 'about:blank',
                title: 'Sharing changed',
                status: 409,
                code: 'connection.conflict',
                requestId: 'sharing-conflict',
              },
              {
                status: 409,
                headers: { 'content-type': 'application/problem+json' },
              },
            );
          }
          const result = {
            connectionId,
            mode: 'restricted' as const,
            revision: 3,
            members: [{ userId, label: 'Jane', active: true }],
          };
          f.update(result);
          return HttpResponse.json({ ...result, replayed: false });
        },
      ),
    );
    const event = userEvent.setup();
    await event.click(
      await screen.findByRole('radio', { name: /Only people you choose/ }),
    );
    await event.click(await screen.findByRole('button', { name: 'Add Jane' }));
    await event.click(screen.getByRole('button', { name: 'Save' }));
    if (failRead) {
      expect(await screen.findByText('sharing-read-failed')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Remove Jane' })).toBeVisible();
      expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
      await event.click(screen.getByRole('button', { name: 'Retry' }));
    }
    expect(
      await screen.findByRole('region', { name: 'Current saved sharing' }),
    ).toBeVisible();
    const review = await screen.findByRole('button', {
      name: 'Keep edits and use latest revision',
    });
    await waitFor(() => {
      expect(review).toBeEnabled();
    });
    expect(
      screen.queryByText('Saving sharing didn’t work. Try again.'),
    ).not.toBeInTheDocument();
    await event.click(review);
    expect(screen.getByRole('button', { name: 'Remove Jane' })).toBeVisible();
    await event.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(bodies).toHaveLength(2);
    });
    expect(bodies[1]).toEqual({
      mode: 'restricted',
      expectedSharingRevision: 2,
      userIds: [userId],
    });
  },
);
