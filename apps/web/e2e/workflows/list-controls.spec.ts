import { expectAccessibleInBothThemes } from '../support/accessibility';
import { expect, test } from '../support/fixtures';
import {
  addCsrfCookie,
  installEditorRoutes,
  remoteDraft,
  workflowId,
  workflowSummary,
  workspaceId,
  workspace,
} from '../workflow-editor/support';
import { workflowListBody } from './list-support';

test('keeps the settled workspace shell while a filter navigation checks the session', async ({
  page,
}) => {
  await installEditorRoutes(page, remoteDraft());
  let releaseUser = (): void => undefined;
  const userHeld = new Promise<void>((resolve) => {
    releaseUser = resolve;
  });
  await page.goto(`/w/${workspaceId}/workflows`);
  const heading = page.getByRole('heading', { name: 'Workflows', exact: true });
  await expect(heading).toBeVisible();
  await page.clock.install();
  await page.route('**/v1/users/me', async (route) => {
    await userHeld;
    await route.fallback();
  });
  const sessionRead = page.waitForRequest('**/v1/users/me');
  const drafts = page.getByRole('button', { name: 'Drafts', exact: true });
  await drafts.click();
  try {
    await sessionRead;
    await page.clock.runFor(300);
    await expect(heading).toBeVisible();
    await expect(drafts).toBeFocused();
  } finally {
    releaseUser();
  }
  await expect(drafts).toHaveAttribute('aria-pressed', 'true');
});

test('keeps workflow controls in place while sorting loads', async ({
  page,
}) => {
  await installEditorRoutes(page, remoteDraft());
  const workflow = workflowSummary('Daily intake').workflow;
  let releaseSort = (): void => undefined;
  const sortHeld = new Promise<void>((resolve) => {
    releaseSort = resolve;
  });
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows?**`,
    async (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.get('order') === 'created_asc') await sortHeld;
      await route.fulfill({ json: workflowListBody(url.href, [workflow]) });
    },
  );
  await page.goto(`/w/${workspaceId}/workflows`);
  const row = page.getByRole('link', { name: 'Daily intake' });
  await expect(row).toBeVisible();
  const sort = page.getByRole('combobox', { name: 'Sort workflows' });
  const before = await sort.boundingBox();
  await sort.click();
  const sortedRead = page.waitForRequest(
    (request) =>
      new URL(request.url()).searchParams.get('order') === 'created_asc',
  );
  await page.getByRole('option', { name: 'Oldest first' }).click();
  try {
    await sortedRead;
    await expect(sort).toHaveText('Recently updated');
    await expect(row).toBeVisible();
    expect(await sort.boundingBox()).toEqual(before);
  } finally {
    releaseSort();
  }
  await expect(sort).toHaveText('Oldest first');
  await expect(row).toBeVisible();
  expect(await sort.boundingBox()).toEqual(before);
});

test('keeps every workflow listed after closing New workflow and focuses search with slash', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1280, height: 768 });
  await addCsrfCookie(context);
  await installEditorRoutes(page, remoteDraft(), {
    accessibleWorkspace: {
      ...workspace,
      capabilities: [...workspace.capabilities, 'workflow:create'],
    },
  });
  const workflows = Array.from({ length: 8 }, (_, index) => ({
    ...workflowSummary(`Workflow ${String(index + 1)}`).workflow,
    id: `aaaaaaaa-aaaa-4aaa-8aaa-${String(index).padStart(12, '0')}`,
  }));
  await page.route(`**/v1/workspaces/${workspaceId}/workflows?**`, (route) =>
    route.fulfill({
      json: workflowListBody(route.request().url(), workflows),
    }),
  );
  await page.goto(`/w/${workspaceId}/workflows`);
  const last = page.getByRole('link', { name: 'Workflow 8', exact: true });
  await expect(last).toBeVisible();

  const create = page.getByRole('button', {
    name: 'New workflow',
    exact: true,
  });
  await create.click();
  const drawer = page.getByRole('dialog', { name: 'New workflow' });
  await expect(drawer.getByLabel('Workflow name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(last).toBeVisible();

  const search = page.getByRole('searchbox', { name: 'Search workflows' });
  await page.keyboard.press('/');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
});

for (const width of [1280, 390]) {
  test(`searches and organizes workflows through compact controls at ${String(width)}px`, async ({
    page,
    context,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 768 });
    await addCsrfCookie(context);
    await installEditorRoutes(page, remoteDraft());
    const reads: URL[] = [];
    const workflow = workflowSummary('Daily intake').workflow;
    await page.route(
      `**/v1/workspaces/${workspaceId}/workflows?**`,
      async (route) => {
        const url = new URL(route.request().url());
        reads.push(url);
        await route.fulfill({
          json: workflowListBody(
            url.href,
            url.searchParams.has('query') ? [] : [workflow],
          ),
        });
      },
    );
    let finishFavorite!: () => Promise<void>;
    await page.route(
      `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/favorite`,
      async (route) => {
        await new Promise<void>((resolve) => {
          finishFavorite = async () => {
            await route.fulfill({
              status: 503,
              contentType: 'application/problem+json',
              json: {
                type: 'urn:pertexo:problem:internal.unexpected',
                title: 'Try again',
                status: 503,
                code: 'internal.unexpected',
                requestId: 'favorite-outage',
              },
            });
            resolve();
          };
        });
      },
    );
    await page.goto(`/w/${workspaceId}/workflows`);
    const row = page.getByRole('link', { name: 'Daily intake' });
    await expect(row).toBeVisible();
    await expectAccessibleInBothThemes(page);
    await expect(
      page
        .getByRole('region', { name: 'Find and organize workflows' })
        .getByRole('button', { name: 'Search', exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Organize selected…' }),
    ).toHaveCount(0);
    await page.getByRole('checkbox', { name: 'Select Daily intake' }).check();
    await expect(
      page.getByRole('button', { name: 'Organize selected…' }),
    ).toBeEnabled();
    await page.getByRole('button', { name: 'Clear selection' }).click();
    await expect(
      page.getByRole('button', { name: 'Organize selected…' }),
    ).toHaveCount(0);
    const search = page.getByRole('searchbox', { name: 'Search workflows' });
    // Each keystroke may read: wait for the read of the whole, trimmed query,
    // not for the first empty result, which an early prefix also shows.
    const searched = page.waitForResponse(
      (response) =>
        new URL(response.url()).searchParams.get('query') === 'Daily intake',
    );
    await search.pressSequentially('Daily intake ');
    await expect(search).toHaveValue('Daily intake ');
    await expect(page).toHaveURL(/query=Daily(?:%20|\+)intake(?:%20|\+)/u);
    await expect(
      page.getByText('No workflows match these filters'),
    ).toBeVisible();
    await searched;
    expect(reads.at(-1)?.searchParams.get('query')).toBe('Daily intake');
    await page.reload();
    await expect(search).toHaveValue('Daily intake ');
    await expect(
      page.getByRole('combobox', { name: 'Filter by folder' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Archived', exact: true }).click();
    await expect(page).toHaveURL(/view=archived/u);
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await expect(row).toBeVisible();
    await expect(page).not.toHaveURL(/query=|view=/u);
    const favorites = page.getByRole('button', {
      name: 'My favorites',
      exact: true,
    });
    await favorites.click();
    await expect(page).toHaveURL(/favoritesOnly=(?:%22)?true/u);
    await expect(favorites).toHaveAttribute('aria-pressed', 'true');
    await expect(favorites).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).not.toHaveURL(/favoritesOnly/u);
    await expect(favorites).toBeFocused();
    await page
      .getByRole('button', { name: 'Actions for Daily intake' })
      .click();
    await expect(
      page.getByRole('menuitem', { name: 'Organize…', exact: true }),
    ).toBeVisible();
    await page
      .getByRole('menuitem', { name: 'Add favorite', exact: true })
      .click();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await page
      .getByRole('button', { name: 'Actions for Daily intake' })
      .click();
    await expect(
      page.getByRole('menuitem', { name: 'Saving favorite…' }),
    ).toBeDisabled();
    await page.getByRole('menu').press('Escape');
    await expect.poll(() => typeof finishFavorite).toBe('function');
    await finishFavorite();
    await expect(
      page.getByRole('alert').filter({ hasText: 'Favorite not saved' }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await testInfo.attach('compact workflow controls', {
      body: await page.screenshot(),
      contentType: 'image/png',
    });
  });
}

for (const width of [1280, 390]) {
  test(`hands viewer row menus back to their trigger at ${String(width)}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 768 });
    await addCsrfCookie(context);
    await installEditorRoutes(page, remoteDraft(), {
      accessibleWorkspace: {
        ...workspace,
        role: 'viewer',
        capabilities: ['workspace:read', 'workflow:read', 'run:read'],
      },
    });
    const alpha = workflowSummary('Alpha').workflow;
    const beta = {
      ...workflowSummary('Beta').workflow,
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    };
    await page.route(`**/v1/workspaces/${workspaceId}/workflows?**`, (route) =>
      route.fulfill({
        json: workflowListBody(route.request().url(), [alpha, beta]),
      }),
    );
    await page.goto(`/w/${workspaceId}/workflows`);
    for (const name of ['Alpha', 'Beta', 'Alpha']) {
      const trigger = page.getByRole('button', {
        name: `Actions for ${name}`,
        exact: true,
      });
      await trigger.click();
      const menu = page.getByRole('menu', {
        name: `Actions for ${name}`,
        exact: true,
      });
      await expect(
        menu.getByRole('menuitem', { name: 'Add favorite', exact: true }),
      ).toBeEnabled();
      await expect(
        menu.getByRole('menuitem', { name: 'Organize…', exact: true }),
      ).toHaveCount(0);
      // Escape belongs to the open popup, including before its autofocus settles.
      await menu.press('Escape');
      await expect(menu).not.toBeVisible();
      await expect(trigger).toBeFocused();
    }
  });
}
