import { screen, waitFor, within } from '@testing-library/react';

import userEvent, { type UserEvent } from '@testing-library/user-event';

import { HttpResponse, http } from 'msw/http';

import { describe, expect, it } from 'vitest';

import { mockServer } from '../../../support/mock-server';

import { renderLoadedApp } from '../../../support/render-app';

import {
  identityHandlers,
  lifecycleChange,
  problem,
  user,
  workspace,
  workspaceId,
} from './fixture';

const suspended = { ...workspace, status: 'suspended' } as const;
const reactivateUrl = `http://pertexo.test/v1/workspaces/${workspaceId}/reactivate`;
const suspendedBanner = /This workspace is suspended\./u;
const button = { name: 'Reactivate workspace' };

/** The workspace list follows the commands the server has accepted. */
function suspendedUntilReactivated() {
  const server = { accepted: false };
  mockServer.use(
    http.get('http://pertexo.test/v1/users/me', () => HttpResponse.json(user)),
    http.get('http://pertexo.test/v1/workspaces', () =>
      HttpResponse.json({
        items: [
          { ...workspace, status: server.accepted ? 'active' : 'suspended' },
        ],
        nextCursor: null,
      }),
    ),
  );
  return server;
}

/** Whether Reactivate asks for a confirmation first is the design's choice. */
async function pressReactivate(actor: UserEvent) {
  const [first] = await screen.findAllByRole('button', button);
  if (first === undefined) throw new Error('No Reactivate workspace button');
  await actor.click(first);
  const confirmation = screen.queryByRole('dialog');
  if (confirmation !== null)
    await actor.click(within(confirmation).getByRole('button', button));
}

describe('reactivating a workspace', () => {
  it('lifts the suspension for someone who may manage it', async () => {
    const server = suspendedUntilReactivated();
    const keys: (string | null)[] = [];
    mockServer.use(
      http.post(reactivateUrl, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        server.accepted = true;
        return HttpResponse.json(lifecycleChange('reactivated'));
      }),
    );
    await renderLoadedApp(`/w/${workspaceId}/settings`);
    expect(await screen.findByText(suspendedBanner)).toBeVisible();

    await pressReactivate(userEvent.setup());

    await waitFor(() => {
      expect(screen.queryByText(suspendedBanner)).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('button', button)).not.toBeInTheDocument();
    expect(keys).toEqual([expect.any(String)]);
  });
  it('shows the current suspended state after an unconfirmed reactivation and resends it with its key', async () => {
    const server = suspendedUntilReactivated();
    const keys: (string | null)[] = [];
    mockServer.use(
      http.post(reactivateUrl, ({ request }) => {
        keys.push(request.headers.get('idempotency-key'));
        if (keys.length === 1) return HttpResponse.error();
        server.accepted = true;
        return HttpResponse.json(lifecycleChange('reactivated'));
      }),
    );
    await renderLoadedApp(`/w/${workspaceId}/settings`, { strict: true });
    const actor = userEvent.setup();

    await pressReactivate(actor);
    await screen.findByText(
      /Saving it again is safe — it won’t change anything twice/u,
    );
    await actor.click(screen.getByRole('button', button));

    await waitFor(() => {
      expect(screen.queryByText(suspendedBanner)).not.toBeInTheDocument();
    });
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
  });
  it('says so when the workspace changed meanwhile', async () => {
    mockServer.use(
      ...identityHandlers(suspended),
      http.post(reactivateUrl, () =>
        problem(409, 'workspace.conflict', 'Workspace conflict'),
      ),
    );
    await renderLoadedApp(`/w/${workspaceId}/settings`);

    await pressReactivate(userEvent.setup());

    expect(
      await screen.findByText(/The workspace changed meanwhile/u),
    ).toBeVisible();
  });

  it.each([
    ['may not manage it', { ...suspended, capabilities: ['workspace:read'] }],
    ['manages an active workspace', workspace],
    [
      'manages a workspace scheduled for deletion',
      { ...workspace, status: 'pending_deletion' },
    ],
  ])('offers no button to someone who %s', async (_who, current) => {
    mockServer.use(...identityHandlers(current));
    await renderLoadedApp(`/w/${workspaceId}/settings`);

    expect(
      await screen.findByRole('heading', { name: 'How it’s known' }),
    ).toBeVisible();
    expect(
      await screen.findByRole('button', { name: /^Copy workspace ID / }),
    ).toBeVisible();
    expect(screen.queryByRole('button', button)).not.toBeInTheDocument();
  });
});
