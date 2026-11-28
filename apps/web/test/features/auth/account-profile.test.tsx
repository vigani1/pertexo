import type { AccessibleWorkspace } from '@pertexo/contracts';
import { createWorkspaceFixture } from '../../support/fixtures/identity';
import { HttpResponse, http } from 'msw/http';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockServer } from '../../support/mock-server';
import { renderLoadedApp } from '../../support/render-app';
import { problem, timestamp, user } from '../../support/fixtures/team';
import { currentUserQueryKey } from '@/features/auth/data/auth.queries';

type Rename = Readonly<{ key: string | null; body: unknown }>;

function accountHandlers(profile: () => typeof user) {
  return [
    http.get('http://pertexo.test/v1/users/me', () =>
      HttpResponse.json(profile()),
    ),
    http.get('http://pertexo.test/v1/auth/account-security', () =>
      HttpResponse.json({
        email: user.email,
        emailVerified: true,
        availableProviders: [],
        twoFactor: { enabled: false, recoveryCodesRemaining: null },
        methods: [],
      }),
    ),
    // The account page lists the person's workspaces.
    http.get('http://pertexo.test/v1/workspaces', () =>
      HttpResponse.json({ items: [], nextCursor: null }),
    ),
  ];
}

function renameHandler(
  renames: Rename[],
  answer: (attempt: number, body: { displayName: string }) => Response,
) {
  return http.patch('http://pertexo.test/v1/users/me', async ({ request }) => {
    const body = (await request.json()) as { displayName: string };
    renames.push({ key: request.headers.get('idempotency-key'), body });
    return answer(renames.length, body);
  });
}

function receipt(displayName: string, revision: number) {
  return HttpResponse.json({
    profile: { ...user, displayName, revision, updatedAt: timestamp },
    changed: true,
    replayed: false,
  });
}

async function editName(actor: ReturnType<typeof userEvent.setup>) {
  await actor.click(
    await screen.findByRole('button', { name: 'Edit your name' }),
  );
  return screen.getByLabelText('Your name');
}

describe('account: display name', () => {
  it('keeps an unsaved edit at its starting revision across refresh and replaces a newer name only after confirmation', async () => {
    let profile = user;
    const renames: Rename[] = [];
    mockServer.use(
      ...accountHandlers(() => profile),
      renameHandler(renames, (attempt, body) =>
        attempt === 1
          ? problem(412, 'user.profile_revision_conflict')
          : receipt(body.displayName, 3),
      ),
    );
    const actor = userEvent.setup();
    const app = await renderLoadedApp('/account/security');
    const input = await editName(actor);
    await actor.clear(input);
    await actor.type(input, 'Local unsaved name');
    profile = { ...user, displayName: 'Other tab name', revision: 2 };
    await act(async () => {
      await app.queryClient.invalidateQueries({
        queryKey: currentUserQueryKey,
      });
      await app.router.invalidate();
    });
    await waitFor(() => {
      expect(app.queryClient.getQueryData(currentUserQueryKey)).toMatchObject({
        revision: 2,
      });
    });
    expect(input).toHaveValue('Local unsaved name');
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(renames).toHaveLength(1);
    });
    expect(renames[0]?.body).toEqual({
      displayName: 'Local unsaved name',
      expectedRevision: 1,
    });
    expect(
      await screen.findByText(
        /changed somewhere else and is now “Other tab name”/u,
      ),
    ).toBeVisible();
    expect(input).toHaveValue('Local unsaved name');
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => {
      expect(renames).toHaveLength(2);
    });
    expect(renames[1]?.body).toEqual({
      displayName: 'Local unsaved name',
      expectedRevision: 2,
    });
    expect(renames[1]?.key).not.toBe(renames[0]?.key);
  });

  it('renames from the identity drawer at the profile revision and confirms with a toast', async () => {
    let profile = user;
    const renames: Rename[] = [];
    mockServer.use(
      ...accountHandlers(() => profile),
      renameHandler(renames, (_attempt, body) => {
        profile = { ...user, displayName: body.displayName, revision: 2 };
        return receipt(body.displayName, 2);
      }),
    );
    const actor = userEvent.setup();
    await renderLoadedApp('/account/security', { strict: true });

    const input = await editName(actor);
    await actor.clear(input);
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText('Enter the name teammates should see.'),
    ).toBeVisible();
    await actor.type(input, '  Ada Lovelace ');
    await actor.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('Your name is now Ada Lovelace'),
    ).toBeVisible();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Ada Lovelace' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Edit your name' }),
    ).not.toBeInTheDocument();
    expect(renames).toEqual([
      {
        key: expect.any(String) as unknown,
        body: { displayName: 'Ada Lovelace', expectedRevision: 1 },
      },
    ]);
  });

  it('repeats an unconfirmed rename exactly and keeps the edit through a conflict', async () => {
    let profile = user;
    const renames: Rename[] = [];
    mockServer.use(
      ...accountHandlers(() => profile),
      renameHandler(renames, (attempt, body) => {
        if (attempt === 1) return HttpResponse.error();
        if (attempt === 2) {
          profile = { ...user, displayName: 'Changed Elsewhere', revision: 2 };
          return problem(412, 'user.profile_revision_conflict');
        }
        return receipt(body.displayName, 3);
      }),
    );
    const actor = userEvent.setup();
    await renderLoadedApp('/account/security');

    const input = await editName(actor);
    await actor.clear(input);
    await actor.type(input, 'Grace Hopper');
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText(/couldn’t confirm whether your name changed/u),
    ).toBeVisible();
    expect(input).toBeDisabled();
    await actor.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByText(
        /changed somewhere else and is now “Changed Elsewhere”/u,
      ),
    ).toBeVisible();
    expect(renames[1]).toEqual(renames[0]);
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText('Your name is now Grace Hopper'),
    ).toBeVisible();
    expect(renames[2]?.body).toEqual({
      displayName: 'Grace Hopper',
      expectedRevision: 2,
    });
    expect(renames[2]?.key).not.toBe(renames[0]?.key);
  });

  it('lists every workspace with the person’s role, and the account’s own facts', async () => {
    const workspaceOf = (
      id: string,
      name: string,
      role: AccessibleWorkspace['role'],
    ) =>
      createWorkspaceFixture({
        id,
        name,
        slug: name.toLowerCase().replaceAll(' ', '-'),
        role,
        capabilities: ['workspace:read'],
        createdAt: timestamp,
        updatedAt: timestamp,
      });
    // Before the account handlers, whose own list is empty: the first
    // matching handler answers.
    mockServer.use(
      http.get('http://pertexo.test/v1/workspaces', () =>
        HttpResponse.json({
          items: [
            workspaceOf(
              'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
              'Control Operations',
              'owner',
            ),
            workspaceOf(
              'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
              'Field Team',
              'viewer',
            ),
          ],
          nextCursor: null,
        }),
      ),
      ...accountHandlers(() => user),
    );
    await renderLoadedApp('/account/security');

    const workspaces = within(
      await screen.findByRole('region', { name: 'Your workspaces' }),
    );
    const field = await workspaces.findByRole('link', { name: /Field Team/u });
    expect(field).toHaveTextContent('Viewer');
    expect(field).toHaveAttribute(
      'href',
      '/w/cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    );
    expect(
      workspaces.getByRole('link', { name: /Control Operations/u }),
    ).toHaveTextContent('Owner');
    const account = within(
      screen.getByRole('region', { name: 'This account' }),
    );
    expect(
      account.getByRole('button', { name: /^Copy account ID/u }),
    ).toBeVisible();
    expect(account.getByText('Time zone')).toBeVisible();
  });
});
