import { expectAccessibleInBothThemes } from './support/accessibility';
import { temporaryTestPath } from '../test/support/temporary-test-path';
import {
  failedRunId,
  installRoutes,
  runId,
  statistics,
  workspaceId,
} from './overview/fixture';
import { expect, test } from './support/fixtures';

test.describe('Home on a phone west of the UTC date boundary', () => {
  test.use({ timezoneId: 'Pacific/Pago_Pago' });

  test('shows a compact Today block after what needs attention on mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const queries = await installRoutes(page, '2026-09-20');
    await page.goto(`/w/${workspaceId}`);

    // Home greets the person; the workspace's name is on its switcher above.
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: /^Good (morning|afternoon|evening)\b/u,
      }),
    ).toBeVisible();
    const attention = page.getByRole('region', { name: 'Needs you' });
    await expect(attention.getByText('Daily intake failed')).toBeVisible();
    await expect(
      attention.getByRole('link', { name: 'Open run' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/runs/${failedRunId}`);
    const today = page.getByRole('region', { name: 'Today' });
    await expect(today.getByText('38 runs finished')).toBeVisible();
    expect(
      queries.dayQueries.map((query) => Object.fromEntries(query)),
    ).toEqual([
      {
        from: '2026-09-20',
        before: '2026-09-21',
        timeZone: 'Pacific/Pago_Pago',
      },
    ]);
    await expect(
      today.getByRole('link', { name: 'Daily intake Succeeded' }),
    ).toHaveAttribute('href', `/w/${workspaceId}/runs/${runId}`);
    await expect(page.getByRole('img', { name: /Timeline of/u })).toBeHidden();
    for (const status of ['running', 'waiting', 'queued', 'failed'])
      expect(
        queries.runQueries.some((query) => query.get('status') === status),
      ).toBe(true);
    expect(
      queries.runQueries
        .find((query) => query.get('status') === 'failed')
        ?.get('createdAtFrom'),
    ).toBeTruthy();
    expect(queries.statisticsQueries.map(String)).toContain('window=24h');

    await expect(
      page
        .getByRole('navigation', { name: 'Workspace' })
        .getByRole('link', { name: 'Home' }),
    ).toHaveAttribute('aria-current', 'page');

    await page.getByRole('button', { name: 'Refresh' }).click();
    await expect(page.getByRole('button', { name: 'Refresh' })).toBeEnabled();
    await expectAccessibleInBothThemes(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
});

test('keeps the current timeline visible while a new time range loads', async ({
  page,
}) => {
  await page.route('**/v1/**', (route) => route.fulfill({ status: 503 }));
  await installRoutes(page);
  let respond = (): void => undefined;
  const held = new Promise<void>((resolve) => {
    respond = resolve;
  });
  await page.route('**/run-statistics?**', async (route) => {
    if (new URL(route.request().url()).searchParams.get('window') === '6h')
      await held;
    await route.fallback();
  });
  await page.goto(`/w/${workspaceId}`);
  const timeline = page.getByRole('img', { name: /Timeline of/u });
  await expect(timeline).toHaveAccessibleName(/over the last hour/u);
  const request = page.waitForRequest(/run-statistics\?window=6h/u);
  await page.getByRole('button', { name: '6 hours', exact: true }).click();
  try {
    await request;
    await expect(timeline).toHaveAccessibleName(/over the last hour/u);
  } finally {
    respond();
  }
  await expect(timeline).toHaveAccessibleName(/over the last 6 hours/u);
});

test('keeps Needs you and the timeline in place while refreshing Home', async ({
  page,
}) => {
  await page.route('**/v1/**', (route) => route.fulfill({ status: 503 }));
  await installRoutes(page);
  let refreshing = false;
  const refreshedAt = '2026-09-21T10:01:00.000000Z';
  let releaseRuns = (): void => undefined;
  const runsHeld = new Promise<void>((resolve) => {
    releaseRuns = resolve;
  });
  await page.route('**/run-statistics?**', async (route) => {
    const query = new URL(route.request().url()).searchParams;
    if (!refreshing || query.get('breakdown') === 'workflow')
      return route.fallback();
    const snapshot = statistics(query.get('window'), false);
    return route.fulfill({
      json: {
        ...snapshot,
        asOf: refreshedAt,
        window: {
          ...snapshot.window,
          createdAtFrom: '2026-09-20T10:01:00.000000Z',
          createdAtBefore: refreshedAt,
        },
      },
    });
  });
  const isRefreshedFailures = (url: string) => {
    const read = new URL(url);
    return (
      read.pathname.endsWith('/runs') &&
      read.searchParams.get('status') === 'failed' &&
      Date.parse(read.searchParams.get('createdAtBefore') ?? '') ===
        Date.parse(refreshedAt)
    );
  };
  await page.route('**/runs?**', async (route) => {
    if (isRefreshedFailures(route.request().url())) await runsHeld;
    await route.fallback();
  });
  await page.goto(`/w/${workspaceId}`);
  const attention = page.getByRole('region', { name: /Needs you/u });
  const failure = attention.getByRole('link', { name: 'Open run' });
  const timeline = page.getByRole('img', { name: /Timeline of/u });
  await expect(failure).toBeVisible();
  await expect(timeline).toBeVisible();
  const before = await timeline.boundingBox();
  const read = page.waitForRequest(
    (request) => isRefreshedFailures(request.url()),
    { timeout: 8_000 },
  );
  refreshing = true;
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  try {
    await read;
    await expect(failure).toBeVisible();
    expect(await timeline.boundingBox()).toEqual(before);
  } finally {
    releaseRuns();
  }
});

test('opens a plotted run from a native timeline link with the keyboard', async ({
  page,
}) => {
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}`);
  const timeline = page.getByRole('group', { name: 'Runs on this timeline' });
  const link = timeline.getByRole('link', { name: /Daily intake: Succeeded/u });
  await expect(link).toHaveAttribute('href', `/w/${workspaceId}/runs/${runId}`);
  await link.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await expect(link.locator('rect')).toHaveCSS(
    'stroke',
    /^(?!rgba\(0, 0, 0, 0\)$).+/u,
  );
  const preview = page.locator('[data-slot="tooltip-content"]');
  await expect(preview).toContainText('Daily intake');
  const bounds = await preview.boundingBox();
  const viewport = page.viewportSize();
  if (bounds === null || viewport === null)
    throw new Error('The timeline preview must be rendered in a viewport.');
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
  await page.screenshot({
    path: temporaryTestPath(
      'pertexo-clean-lifecycles.j9etnz/loom-keyboard.png',
    ),
  });
  await page.keyboard.press('Escape');
  await expect(preview).toBeHidden();
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(
    new RegExp(`/w/${workspaceId}/runs/${runId}$`, 'u'),
  );
});

test('opens the featured run through its native link in Today', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}`);
  const link = page
    .getByRole('region', { name: 'Today' })
    .getByRole('link', { name: 'Daily intake Succeeded' });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(
    new RegExp(`/w/${workspaceId}/runs/${runId}$`, 'u'),
  );
});
