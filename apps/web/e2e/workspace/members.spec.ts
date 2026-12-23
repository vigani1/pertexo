import { createWorkspaceFixture } from '../../test/support/fixtures/identity';
import { expect, test } from '../support/fixtures';
import {
  workspaceId,
  firstMemberId,
  timestamp,
  member,
  installRoutes,
} from './members/fixture';

test('opens the authorized member directory and paginates it', async ({
  page,
}) => {
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}/workflows`);
  const navigation = page.getByRole('navigation', { name: 'Workspace' });
  await navigation.getByRole('link', { name: 'Team' }).click();

  await expect(page).toHaveURL(`/w/${workspaceId}/team`);
  await expect(navigation.getByRole('link', { name: 'Team' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByText('Ada Operator')).toBeVisible();
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(page.getByText('Lin Builder')).toBeVisible();
});

test('keeps the member directory reachable and bounded on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}/workflows`);
  const bar = page.getByRole('navigation', { name: 'Workspace' });
  await bar.getByRole('button', { name: 'More' }).click();
  await page
    .getByRole('dialog', { name: 'More' })
    .getByRole('link', { name: 'Team' })
    .click();

  await expect(page).toHaveURL(`/w/${workspaceId}/team`);
  await expect(bar.getByRole('button', { name: 'More' })).toBeVisible();
  await expect(page.getByText('Ada Operator')).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Owner' }).getByText('Ada Operator'),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test('confirms a role change and sends its exact revision and command key', async ({
  page,
}) => {
  const csrfToken = 'member-role-browser-csrf-token-123456';
  let authoritativeRole = 'viewer';
  let authoritativeRevision = 1;
  await page
    .context()
    .addCookies([
      { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
    ]);
  await installRoutes(page);
  await page.route('**/v1/workspaces?**', (route) =>
    route.fulfill({
      json: {
        items: [
          createWorkspaceFixture({
            id: workspaceId,
            capabilities: ['workspace:read', 'member:read', 'member:manage'],
            createdAt: timestamp,
            updatedAt: timestamp,
          }),
        ],
        nextCursor: null,
      },
    }),
  );
  await page.route(
    `**/v1/workspaces/${workspaceId}/members/${firstMemberId}/role`,
    async (route) => {
      const request = route.request();
      expect(request.headers()['x-csrf-token']).toBe(csrfToken);
      expect(request.headers()['idempotency-key']).toBeTruthy();
      expect(request.postDataJSON()).toEqual({
        role: 'operator',
        expectedRoleRevision: 1,
      });
      authoritativeRole = 'operator';
      authoritativeRevision = 2;
      await route.fulfill({
        json: {
          userId: firstMemberId,
          role: 'operator',
          roleRevision: 2,
          changed: true,
          replayed: false,
        },
      });
    },
  );
  await page.route(`**/v1/workspaces/${workspaceId}/members?**`, (route) =>
    route.fulfill({
      json: {
        items: [
          {
            ...member(firstMemberId, 'Ada Operator', authoritativeRole),
            roleRevision: authoritativeRevision,
          },
        ],
        nextCursor: null,
      },
    }),
  );

  await page.goto(`/w/${workspaceId}/team`);
  await page.getByRole('combobox', { name: 'Role for Ada Operator' }).click();
  await page.getByRole('option', { name: 'Operator' }).click();
  const confirmation = page.getByRole('dialog', {
    name: 'Make Ada Operator an Operator?',
  });
  await expect(confirmation.getByText(/signed out everywhere/u)).toBeVisible();
  await confirmation.getByRole('button', { name: 'Change role' }).click();
  await expect(confirmation).not.toBeVisible();
  await expect(page.getByText('Ada Operator is now an Operator')).toBeVisible();
  await expect(
    page.getByRole('combobox', { name: 'Role for Ada Operator' }),
  ).toHaveText('Operator');
});

test('creates an invitation and refreshes the authoritative pending list', async ({
  page,
}) => {
  const csrfToken = 'invitation-browser-csrf-token-123456';
  const invitationId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  let invitations: object[] = [];
  await page
    .context()
    .addCookies([
      { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
    ]);
  await installRoutes(page);
  await page.route('**/v1/workspaces?**', (route) =>
    route.fulfill({
      json: {
        items: [
          createWorkspaceFixture({
            id: workspaceId,
            capabilities: ['workspace:read', 'member:read', 'member:manage'],
            createdAt: timestamp,
            updatedAt: timestamp,
          }),
        ],
        nextCursor: null,
      },
    }),
  );
  await page.route(
    `**/v1/workspaces/${workspaceId}/invitations**`,
    async (route) => {
      const request = route.request();
      if (request.method() === 'GET') {
        await route.fulfill({
          json: {
            issuanceAvailable: true,
            items: invitations,
            nextCursor: null,
          },
        });
        return;
      }
      expect(request.headers()['x-csrf-token']).toBe(csrfToken);
      expect(request.headers()['idempotency-key']).toBeTruthy();
      expect(request.postDataJSON()).toEqual({
        email: 'new.builder@example.test',
        role: 'builder',
      });
      const invitation = {
        id: invitationId,
        email: 'new.builder@example.test',
        role: 'builder',
        status: 'pending',
        revision: 1,
        deliveryStatus: 'queued',
        expiresAt: '2026-09-22T10:00:00.000Z',
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      invitations = [invitation];
      await route.fulfill({
        status: 202,
        json: { invitation, replayed: false },
      });
    },
  );

  await page.goto(`/w/${workspaceId}/team`);
  await page.getByRole('button', { name: 'Invite people' }).click();
  const lens = page.locator('[data-slot="sheet-content"]');
  await lens.getByLabel('Email addresses').fill('new.builder@example.test');
  const roles = lens.getByRole('radiogroup', { name: 'Role' });
  await expect(roles.getByRole('radio', { name: /^Viewer/u })).toBeChecked();
  const builder = roles.getByRole('radio', { name: /^Builder/u });
  await expect(builder).toBeVisible();
  await builder.click();
  await expect(builder).toBeChecked();
  await lens.getByRole('button', { name: 'Send invitation' }).click();
  await expect(
    page.getByText('Invitation sent to new.builder@example.test'),
  ).toBeVisible();

  await expect(page.getByRole('list', { name: 'Invitations' })).toBeHidden();
  await page.getByRole('button', { name: /^Invitations/u }).click();
  const row = page
    .getByRole('list', { name: 'Invitations' })
    .getByRole('listitem')
    .filter({ hasText: 'new.builder@example.test' });
  await expect(row.getByText('Builder', { exact: true })).toBeVisible();
  await expect(row.getByText(/^Sending/u)).toBeVisible();
});

for (const width of [390, 1280]) {
  test(`explains disabled invitation sending at ${String(width)} pixels`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 768 });
    await installRoutes(page);
    await page.route('**/v1/workspaces?**', (route) =>
      route.fulfill({
        json: {
          items: [
            createWorkspaceFixture({
              id: workspaceId,
              capabilities: ['workspace:read', 'member:read', 'member:manage'],
              createdAt: timestamp,
              updatedAt: timestamp,
            }),
          ],
          nextCursor: null,
        },
      }),
    );
    await page.route(
      `**/v1/workspaces/${workspaceId}/invitations?**`,
      (route) =>
        route.fulfill({
          json: {
            issuanceAvailable: false,
            items: [
              {
                id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
                email: 'existing@example.test',
                role: 'viewer',
                status: 'pending',
                revision: 1,
                deliveryStatus: 'queued',
                expiresAt: '2026-10-22T10:00:00.000Z',
                createdAt: timestamp,
                updatedAt: timestamp,
              },
              {
                id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
                email: 'joined@example.test',
                role: 'viewer',
                status: 'accepted',
                revision: 1,
                deliveryStatus: 'canceled',
                expiresAt: '2026-10-22T10:00:00.000Z',
                createdAt: timestamp,
                updatedAt: timestamp,
              },
            ],
            nextCursor: null,
          },
        }),
    );
    await page.goto(`/w/${workspaceId}/team?tab=invitations&invite=true`);
    await expect(
      page.getByText(
        'Invitations are unavailable on this server. Ask the person running Pertexo to set them up.',
      ),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Invite people' }),
    ).toBeDisabled();
    await expect(page.locator('[data-slot="sheet-content"]')).toHaveCount(0);
    const joined = page
      .getByRole('list', { name: 'Invitations' })
      .getByRole('listitem')
      .filter({ hasText: 'joined@example.test' });
    await expect(joined).toContainText('Accepted');
    await expect(joined).not.toContainText('Not sent');
    await page
      .getByRole('button', { name: 'Actions for existing@example.test' })
      .click();
    await expect(
      page.getByRole('menuitem', { name: 'Send a new link' }),
    ).toBeDisabled();
    await expect(
      page.getByRole('menuitem', { name: 'Revoke invitation' }),
    ).toBeEnabled();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}
