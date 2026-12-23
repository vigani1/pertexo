import { mkdir } from 'node:fs/promises';
import { test, expect, type Page } from '../../support/fixtures';
import { fixtureRun } from '../../../test/support/fixtures/run';
import { succeededRunId } from './activity-data';
import { installWorkflowTabRoutes, liveVersionId } from './workflow-data';
import {
  addCsrfCookie,
  editorUrl,
  workflowId,
  workspaceId,
} from '../../workflow-editor/support';
import { mockIdentity } from '../auth/fixture';
import { installPublicScreenRoutes, installWorkspaceRoutes } from './fixture';
import { workspaceScreens } from './screens';
import { checkDesignAlignment } from './design-alignment';

test.describe.configure({ mode: 'parallel' });

const viewports = [
  [390, 844],
  [768, 1024],
  [1024, 1366],
  [1024, 768],
  [1280, 900],
  [1440, 900],
] as const;
// Set by hand to keep screenshots for comparing with the design boards.
const capture = process.env.PERTEXO_WEFT_SHOTS;

for (const [width, height] of viewports) {
  test.describe(`${String(width)}x${String(height)}`, () => {
    const touch = width <= 1024;
    test.use({ viewport: { width, height }, hasTouch: touch });

    for (const screen of workspaceScreens)
      for (const colorScheme of ['light', 'dark'] as const) {
        test(`${screen.name} fits in ${colorScheme}`, async ({
          page,
          context,
        }) => {
          await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
          await mockIdentity(page, { authenticated: false });
          if (screen.signedOut === true) await installPublicScreenRoutes(page);
          else {
            await installWorkspaceRoutes(page);
            await addCsrfCookie(context);
          }
          await screen.prepare?.(page);
          await page.goto(screen.path);
          await screen.open?.(page);
          await expect(screen.ready(page)).toBeVisible();
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
            `${screen.name} fits without horizontal page scroll`,
          ).toBeLessThanOrEqual(width);
          if (touch) {
            if (screen.name === 'public-form') {
              await expect(
                page.getByRole('combobox', { name: 'Currency' }),
              ).toBeVisible();
            }
            const targets = await page.evaluate(() =>
              [
                ...document.querySelectorAll(
                  '[data-slot="button"], [data-slot="tabs-trigger"], [data-slot="dropdown-menu-item"], select, [role="grid"] td button, [data-slot="disclosure"] > summary',
                ),
              ]
                .filter(
                  (element) =>
                    !element.closest(
                      '[inert], [aria-hidden="true"], .react-flow__viewport',
                    ) &&
                    element.getClientRects().length > 0 &&
                    getComputedStyle(element).visibility === 'visible',
                )
                .flatMap((element) => {
                  const box = element.getBoundingClientRect();
                  return box.height >= 39.99 && box.width >= 39.99
                    ? []
                    : [
                        element.getAttribute('aria-label') ??
                          element.textContent.trim(),
                      ];
                }),
            );
            expect(targets, 'Shared touch controls have 40px targets').toEqual(
              [],
            );
          }
          if (screen.name === 'workflow-settings')
            await checkSettingsLayout(page, width);
          await checkBoardDetails(page, screen.name, width, touch);
          if (screen.name === 'versions') {
            const draft = page.getByRole('link', {
              name: /^Draft becomes v\d+/u,
            });
            await expect(
              draft.getByText('Saved', { exact: false }),
            ).toBeVisible();
            await expect(draft).toContainText(/\d+ unpublished changes/u);
            await expect(draft.locator('time')).toHaveAttribute(
              'datetime',
              /T/u,
            );
          }
          if (screen.name === 'home' && width < 768) {
            const today = page.getByRole('region', { name: 'Today' });
            await expect(
              today.getByRole('link', { name: '38 runs finished' }),
            ).toBeVisible();
            await expect(today.getByText('Read the invoice')).toBeVisible();
          }
          if (screen.name === 'build') {
            const count =
              width < 640 ? /^\d+ changes$/u : /\d+ unpublished changes/u;
            await expect(page.getByText(count)).toBeVisible();
          }
          await page.evaluate(() => document.fonts.ready);
          if (capture) {
            await mkdir(capture, { recursive: true });
            await page.screenshot({
              path: `${capture}/${screen.name}-${String(width)}x${String(height)}-${colorScheme}.png`,
              fullPage: (await page.getByRole('dialog').count()) === 0,
            });
          }
          if (screen.name === 'versions-detail') {
            const back = page.getByRole('button', {
              name: 'All versions',
              exact: true,
            });
            const list = page.getByRole('navigation', { name: 'Versions' });
            if (width < 900) {
              await expect(list).toBeHidden();
              await expect(back).toBeFocused();
              await back.click();
              await expect(list).toBeVisible();
              await expect(
                list.getByRole('button', { name: /^v2\b/u }),
              ).toBeFocused();
            } else {
              await expect(list).toBeVisible();
              await expect(back).toBeHidden();
            }
          }
          if (width < 600 && screen.name === 'create-workflow') {
            const drawer = await screen.ready(page).boundingBox();
            // A window, not a sheet: it keeps a 12px margin at each side.
            expect(drawer?.x).toBe(12);
            expect(drawer?.width).toBeGreaterThan(width - 40);
          }
        });
      }
  });
}

async function checkBoardDetails(
  page: Page,
  name: string,
  width: number,
  touch: boolean,
) {
  if (name === 'triggers') {
    const schedule = page.getByRole('article', { name: /^Schedule:/u }).first();
    await expect(
      schedule
        .getByText('Started a run', { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await expect(schedule.locator('time:visible')).toHaveAttribute(
      'datetime',
      '2026-11-27T07:00:00.000Z',
    );
  }
  if (name === 'audit') {
    await checkAuditTime(page);
    if (touch) {
      const eventLink = page
        .getByRole('link', { name: 'Open workflow' })
        .first();
      await expect(eventLink).toBeVisible();
      expect((await eventLink.boundingBox())?.height).toBeGreaterThanOrEqual(
        40,
      );
    }
  }
  await checkDesignAlignment(page, name, width);
  if (name === 'workspaces')
    await expect(
      page.getByText('Active', { exact: true }).first(),
    ).toBeVisible();
  if (name === 'table-detail' && width === 390) {
    const records = page.getByRole('table', { name: /rows$/u });
    await expect(records).toBeVisible();
    expect(
      await records.evaluate((table) => {
        const bounds = table.getBoundingClientRect();
        return [...table.querySelectorAll('td')].every((cell) => {
          const box = cell.getBoundingClientRect();
          return (
            box.left >= bounds.left &&
            box.right <= bounds.right &&
            box.right <= innerWidth
          );
        });
      }),
    ).toBe(true);
  }
}

async function checkSettingsLayout(page: Page, width: number) {
  const destination = page.getByRole('combobox', {
    name: 'Send failure alerts to',
  });
  await expect(destination).toBeVisible();
  expect((await destination.boundingBox())?.width).toBeGreaterThanOrEqual(144);
  const autoPause = page.getByRole('region', { name: 'Automatic pause' });
  await expect(
    autoPause.getByText('Auto-pause for this workflow', { exact: true }),
  ).toBeVisible();
  await expect(
    autoPause.getByRole('switch', { name: 'Auto-pause for this workflow' }),
  ).toBeVisible();
  const concurrency = page.getByRole('region', {
    name: 'Runs at once',
  });
  const overflow = concurrency.getByRole('combobox', {
    name: 'When the limit is reached',
  });
  const limit = concurrency.getByRole('textbox', { name: 'Limit' });
  await expect(limit).toBeVisible();
  await expect(overflow).toBeVisible();
  const field = await limit.boundingBox();
  const choice = await overflow.boundingBox();
  if (field === null || choice === null) throw new Error('Missing a control');
  // A text field and a choice side by side are one height, on one line.
  expect(field.height).toBe(choice.height);
  if (width >= 640) expect(field.y).toBe(choice.y);
  // With room, the settings column starts beside the words, not under them.
  if (width >= 1024) {
    const heading = await concurrency
      .getByRole('heading', { name: 'Runs at once' })
      .boundingBox();
    const form = await concurrency.locator('form').boundingBox();
    if (heading === null || form === null) throw new Error('Missing a setting');
    expect(field.x).toBeGreaterThan(heading.x + heading.width);
    expect(form.y).toBeLessThan(heading.y + 48);
  }
  const errorSave = page.getByRole('button', {
    name: 'Save error workflow',
  });
  const quietFill = await concurrency
    .getByRole('button', { name: 'Save concurrency limit' })
    .evaluate((button) => getComputedStyle(button).backgroundColor);
  await expect(errorSave).toHaveCSS('background-color', quietFill);
}

async function checkAuditTime(page: Page) {
  const eventTime = page
    .locator('time[datetime]')
    .filter({ visible: true })
    .first();
  await expect(eventTime).toBeVisible();
  const localClock = await eventTime.evaluate((time) =>
    new Intl.DateTimeFormat(navigator.language, {
      timeStyle: 'short',
    }).format(new Date(time.getAttribute('datetime') ?? '')),
  );
  await expect(eventTime).toHaveText(localClock);
}

test('Home shows the same 24-hour failures in its header and Needs you', async ({
  page,
}) => {
  await installWorkspaceRoutes(page);
  await page.goto(`/w/${workspaceId}`);
  await expect(page.getByText(/^\d+ failed in 24 h$/u)).toHaveText(
    '1 failed in 24 h',
  );
  const attention = page.getByRole('region', { name: 'Needs you' });
  const incidents = attention.getByRole('listitem');
  await expect(incidents).toHaveCount(4);
  await expect(incidents.nth(0)).toContainText('Invoice intake failed');
  await expect(incidents.nth(1)).toContainText('Invoice intake timed out');
  await expect(incidents.nth(2)).toContainText(
    'Invoice intake has an unknown outcome',
  );
  await expect(incidents.nth(3)).toContainText(
    'Slack finance needs reconnecting',
  );
  await expect(
    incidents.nth(3).getByRole('link', { name: 'Reconnect', exact: true }),
  ).toHaveAttribute(
    'href',
    `/w/${workspaceId}/connections?connection=66666666-0000-4000-8000-000000000002`,
  );
  await expect(
    incidents.nth(0).getByRole('link', { name: 'Open run' }),
  ).toHaveAttribute(
    'href',
    `/w/${workspaceId}/runs/11000000-0000-4000-8000-000000000007`,
  );
});

for (const workflowType of ['without-form', 'manual-only'] as const) {
  test(`starts the published ${workflowType} workflow directly from Triggers`, async ({
    page,
    context,
  }) => {
    await installWorkspaceRoutes(page);
    await installWorkflowTabRoutes(page, workflowType);
    await addCsrfCookie(context);
    await page.route(
      `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/runs`,
      (route) =>
        route.fulfill({
          status: 201,
          json: {
            run: fixtureRun(succeededRunId, 'succeeded', {
              workspaceId,
              workflowId,
              workflowVersionId: liveVersionId,
            }),
            replayed: false,
          },
        }),
    );
    await page.goto(`${editorUrl}/triggers`);
    if (workflowType === 'manual-only')
      await expect(
        page.getByText(/^This version starts by hand\./u),
      ).toBeVisible();
    const run = page.getByRole('button', { name: 'Run now', exact: true });
    await expect(run).toBeVisible();
    const sent = page.waitForRequest(
      (request) =>
        request.method() === 'POST' &&
        request.url().endsWith(`/workflows/${workflowId}/runs`),
    );
    await run.click();
    const request = await sent;
    expect(request.postDataJSON()).toEqual({ input: {} });
    expect(request.headers()['idempotency-key']).toBeTruthy();
    await expect(page).toHaveURL(`/w/${workspaceId}/runs/${succeededRunId}`);
  });
}

test('separates workspace day counts from the filtered run archive', async ({
  page,
}) => {
  await installWorkspaceRoutes(page);
  await page.route(
    `**/v1/workspaces/${workspaceId}/run-days?*`,
    async (route) => {
      const url = new URL(route.request().url());
      const before = url.searchParams.get('before');
      if (before === null)
        throw new Error('Expected a bounded run-days request');
      const today = new Date(`${before}T00:00:00.000Z`);
      today.setUTCDate(today.getUTCDate() - 1);
      await route.fulfill({
        json: {
          items: [
            {
              day: today.toISOString().slice(0, 10),
              runs: 48,
              failed: 1,
              finished: 47,
            },
          ],
        },
      });
    },
  );
  await page.goto(`/w/${workspaceId}/runs?status=failed`);
  const dayStrip = page.getByRole('group', {
    name: 'Jump to a day',
  });
  await expect(dayStrip).toHaveAccessibleDescription(
    'Daily totals for all workspace runs.',
  );
  await expect(
    dayStrip.getByRole('button', { name: /Today.*48 runs/u }),
  ).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Trigger' })).toBeVisible();
});

test('moves focus between connection records with the arrow keys', async ({
  page,
}) => {
  await installWorkspaceRoutes(page);
  await page.goto(`/w/${workspaceId}/connections`);
  const list = page.getByRole('list', { name: 'Connections' });
  const first = list.getByRole('button').first();
  const second = list.getByRole('button').nth(1);
  await first.focus();
  await first.press('ArrowDown');
  await expect(second).toBeFocused();
  await second.press('ArrowUp');
  await expect(first).toBeFocused();
});
