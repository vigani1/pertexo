import {
  expectAccessibleInBothThemes,
  expectFitsAndTappable,
} from './support/accessibility';
import {
  csrfToken,
  firstRunId,
  installRoutes,
  replayRunId,
  run,
  workflowId,
  workflowVersionId,
  workspaceId,
} from './run-history/fixture';

import { expect, test } from './support/fixtures';
import { randomUUID } from 'node:crypto';

test('keeps the Runs page in place while a status filter loads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1330, height: 700 });
  await page.route('**/v1/**', (route) => route.fulfill({ status: 503 }));
  await installRoutes(page);
  let respond = (): void => undefined;
  const responseHeld = new Promise<void>((resolve) => {
    respond = resolve;
  });
  await page.route(`**/v1/workspaces/${workspaceId}/runs?**`, async (route) => {
    const status = new URL(route.request().url()).searchParams.get('status');
    if (status === 'failed') await responseHeld;
    const sample = status === 'failed' ? 'failed' : 'succeeded';
    await route.fulfill({
      json: {
        items: Array.from({ length: 6 }, () =>
          run(
            randomUUID(),
            sample,
            sample === 'failed' ? 'Failed order' : 'Previous order',
          ),
        ),
        nextCursor: null,
      },
    });
  });

  await page.goto(`/w/${workspaceId}/runs`);
  const previousRow = page.getByText('Previous order', { exact: true }).first();
  await expect(previousRow).toBeAttached();
  await page.evaluate(() => {
    window.scrollTo(0, 40);
  });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(40);

  const status = page.getByRole('combobox', { name: 'Status' });
  await status.click();
  await page.getByRole('option', { name: 'Failed', exact: true }).click();
  try {
    await expect(page).toHaveURL(/status=failed/u);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(40);
    await expect(previousRow).toBeAttached();
  } finally {
    respond();
  }
  await expect(
    page.getByText('Failed order', { exact: true }).first(),
  ).toBeVisible();
  await expect(previousRow).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(40);
});

test('filters and paginates workspace history, then opens the exact run', async ({
  page,
}) => {
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}/runs`);

  await expect(
    page
      .getByRole('navigation', { name: 'Workspace' })
      .getByRole('link', { name: /^Runs/u }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(
    page.getByRole('button', { name: 'Copy run ID eeee…eeee' }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Workspace' })
      .getByRole('link', { name: 'Runs, 2 running' }),
  ).toBeVisible();
  await expect(page.getByText(firstRunId)).toHaveCount(0);
  await expect(
    page.getByRole('group', { name: 'View' }).getByRole('button'),
  ).toHaveText(['List', 'Timeline']);
  await expectAccessibleInBothThemes(page);
  await page.getByRole('button', { name: 'Load more' }).click();
  await expect(
    page.getByRole('button', { name: 'Copy run ID ffff…ffff' }),
  ).toBeVisible();

  await page.getByRole('combobox', { name: 'Status' }).click();
  await page.getByRole('option', { name: 'Succeeded' }).click();
  await expect(page).toHaveURL(/status=succeeded/u);
  await page.getByLabel('Workflow name').fill('Customer');
  await page.getByLabel('Workflow name').press('Enter');
  await expect(page).toHaveURL(/workflowNamePrefix=Customer/u);
  await page.getByRole('button', { name: 'When: Any time' }).click();
  // One click selects a range of just that day.
  const today = page.locator('button[aria-current="date"]');
  await today.click();
  await expect(today).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/createdAtFrom=/u);
  await expect(page).toHaveURL(/range=custom/u);
  await expect(
    page.getByRole('button', { name: 'Copy run ID ffff…ffff' }),
  ).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('dialog', { name: 'When runs started' }),
  ).toBeHidden();
  await page.getByRole('combobox', { name: 'Status' }).click();
  await page.getByRole('option', { name: 'Any status' }).click();
  await expect(page).not.toHaveURL(/status=succeeded/u);

  await page.getByRole('link', { name: 'Customer onboarding' }).first().click();
  await expect(page).toHaveURL(`/w/${workspaceId}/runs/${firstRunId}`);
  await expect(
    page.getByRole('heading', { level: 1, name: /^Succeeded in/u }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'v1' })).toHaveAttribute(
    'href',
    `/w/${workspaceId}/workflows/${workflowId}/versions`,
  );
});

// Loading must finish before selection and insertion can begin in the editor.
test('waits for saved input before editing a replay at phone width', async ({
  context,
  page,
}) => {
  await context.addCookies([
    { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
  ]);
  await installRoutes(page);
  await page.setViewportSize({ width: 375, height: 768 });
  let answerInput = (): void => undefined;
  const inputHeld = new Promise<void>((resolve) => {
    answerInput = resolve;
  });
  await page.route(`**/runs/${firstRunId}/input`, async (route) => {
    await inputHeld;
    await route.fallback();
  });
  await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);

  await page.getByRole('button', { name: 'Replay' }).click();
  const dialog = page.getByRole('dialog', { name: 'Replay this run' });
  const typed = '{"incident":"INC-42"}';
  const editor = dialog.getByLabel('Replay input (JSON)');
  await expect(editor).toBeDisabled();
  await expect(
    dialog.getByRole('button', { name: 'Replay run' }),
  ).toBeDisabled();
  answerInput();
  await editor.fill(typed);
  await expect(editor).toHaveValue(typed);
  const replay = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().endsWith(`/runs/${firstRunId}/replay`),
  );
  await dialog.getByRole('button', { name: 'Replay run' }).click();

  const sent = (await replay).postDataJSON() as { input: unknown };
  expect(sent.input).toEqual({ incident: 'INC-42' });
  await expect(page).toHaveURL(`/w/${workspaceId}/runs/${replayRunId}`);
});

test('keeps the new run’s actions clear of the replay message at phone width', async ({
  context,
  page,
}) => {
  await context.addCookies([
    { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
  ]);
  await installRoutes(page);
  await page.setViewportSize({ width: 375, height: 768 });
  await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);
  await page.getByRole('button', { name: 'Replay' }).click();
  const dialog = page.getByRole('dialog', { name: 'Replay this run' });
  await dialog.getByLabel('Replay input (JSON)').fill('{"incident":"INC-42"}');
  await dialog.getByRole('button', { name: 'Replay run' }).click();
  await expect(page).toHaveURL(`/w/${workspaceId}/runs/${replayRunId}`);
  const message = page
    .locator('[data-slot="toast-viewport"]')
    .getByRole('dialog');
  await expect(message).toContainText('Replay started');
  const actions = page.getByRole('group', { name: 'Run actions' });
  await expect(actions).toBeVisible();
  await expect
    .poll(async () => {
      const shown = await message.boundingBox();
      const bar = await actions.boundingBox();
      if (shown === null || bar === null) return 'not shown';
      return shown.y + shown.height <= bar.y ? 'clear' : 'covered';
    })
    .toBe('clear');
});

test('a message leaves on time under a resting pointer and waits for a moving one', async ({
  context,
  page,
}) => {
  await context.addCookies([
    { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
  ]);
  await installRoutes(page);
  await page.setViewportSize({ width: 1280, height: 768 });
  const message = page
    .locator('[data-slot="toast-viewport"]')
    .getByRole('dialog');
  // The pointer is already where the message will appear.
  const replayWithPointerAtMessage = async () => {
    let accept = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      accept = resolve;
    });
    await page.route(
      `**/runs/${firstRunId}/replay`,
      async (route) => {
        await held;
        await route.fallback();
      },
      { times: 1 },
    );
    await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);
    await page.getByRole('button', { name: 'Replay' }).click();
    const dialog = page.getByRole('dialog', { name: 'Replay this run' });
    await dialog
      .getByLabel('Replay input (JSON)')
      .fill('{"incident":"INC-42"}');
    await dialog.getByRole('button', { name: 'Replay run' }).click();
    await page.mouse.move(1100, 725);
    accept();
    await expect(message).toBeVisible();
    await expect(message.locator(':scope:hover')).toHaveCount(1);
  };

  await replayWithPointerAtMessage();
  await expect(message).toBeHidden({ timeout: 7_000 });

  await replayWithPointerAtMessage();
  await page.mouse.move(1105, 727);
  // Longer than the four seconds a message stays by itself.
  await page.waitForTimeout(5_500);
  await expect(message).toBeVisible();
  await page.mouse.move(400, 300);
  await expect(message).toBeHidden({ timeout: 7_000 });
});

test('replays the exact displayed version from its own input', async ({
  context,
  page,
}) => {
  await context.addCookies([
    { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
  ]);
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);

  await page.getByRole('button', { name: 'Replay' }).click();
  const dialog = page.getByRole('dialog', { name: 'Replay this run' });
  await expect(dialog.getByText(/with this run’s input/u)).toBeVisible();
  const input = dialog.getByLabel('Replay input (JSON)');
  await expect(input).toHaveValue(/"incident": "INC-41"/u);
  await input.fill('{"incident":"INC-42"}');
  await dialog.getByRole('button', { name: 'Replay run' }).click();

  await expect(page).toHaveURL(`/w/${workspaceId}/runs/${replayRunId}`);
  await expect(
    page.getByRole('button', { name: 'Copy run ID 1111…1111' }),
  ).toBeVisible();
  await expect(page.getByText('Replay started')).toBeVisible();
});

test('fits run history and its row menu at 768px', async ({ page }, info) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await installRoutes(page);
  await page.goto(`/w/${workspaceId}/runs`);
  await expect(
    page.getByRole('button', { name: 'Copy run ID eeee…eeee' }),
  ).toBeVisible();
  await expectFitsAndTappable(page);
  const menus = page
    .getByRole('main')
    .getByRole('button', { name: /actions/iu });
  for (const menu of await menus.all()) {
    const box = await menu.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(768);
  }
  await page.screenshot({
    path: info.outputPath('runs-768.png'),
    fullPage: true,
  });
});

test('keeps a maximum-length workflow identity accessible and contained on mobile', async ({
  page,
}) => {
  const workflowName = 'W'.repeat(128);
  await page.setViewportSize({ width: 390, height: 844 });
  await installRoutes(page, workflowName);
  await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);

  await expect(
    page.getByRole('heading', { level: 1, name: /^Succeeded in/u }),
  ).toBeVisible();
  // The breadcrumb names the workflow too; this is the header's own link.
  const name = page.getByRole('main').getByRole('link', { name: workflowName });
  await expect(name).toBeVisible();
  const box = await name.boundingBox();
  expect(box).not.toBeNull();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(390);
  await expect(
    page.getByRole('button', { name: 'Copy run ID eeee…eeee' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test('contains long applied filters and keeps keyboard removal reachable', async ({
  page,
}, testInfo) => {
  const longPrefix = 'W'.repeat(128);
  await installRoutes(page);
  await page.goto(
    `/w/${workspaceId}/runs?workflowNamePrefix=${longPrefix}&workflowId=${workflowId}`,
  );

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const chip = page.getByRole('button', {
      name: `Remove filter Name: ${longPrefix}`,
    });
    await expect(chip).toHaveAttribute('title', `Name: ${longPrefix}`);
    const box = await chip.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    if (width === 390) {
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach('long-applied-filter-390', {
        body: screenshot,
        contentType: 'image/png',
      });
      if (process.env.PERTEXO_VISUAL_EVIDENCE_DIR !== undefined)
        await page.screenshot({
          path: `${process.env.PERTEXO_VISUAL_EVIDENCE_DIR}/long-applied-filter-390.png`,
          fullPage: true,
        });
    }
  }

  const prefixChip = page.getByRole('button', {
    name: `Remove filter Name: ${longPrefix}`,
  });
  await prefixChip.focus();
  await page.keyboard.press('Enter');
  await expect(page).not.toHaveURL(/workflowNamePrefix=/u);
  await expect(page).toHaveURL(new RegExp(`workflowId=${workflowId}`, 'u'));
  await expect(
    page.getByRole('button', {
      name: 'Remove filter Workflow: Customer onboarding',
    }),
  ).toBeVisible();
});

for (const width of [1280, 375])
  test(`shows bounded error-workflow capacity waiting and its refusal at ${String(width)}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 768 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await installRoutes(page);
    let status: 'pending' | 'refused' = 'pending';
    const deadline = new Date(Date.now() + 15 * 60_000).toISOString();
    await page.route(
      `**/v1/workspaces/${workspaceId}/runs/${firstRunId}`,
      (route) =>
        route.fulfill({
          json: {
            run: run(firstRunId, 'failed'),
            nodes: [],
            errorWorkflow: {
              status,
              targetWorkflowId: workflowId,
              targetVersionId: workflowVersionId,
              acceptedRunId: null,
              queueWaitExpiresAt: deadline,
              refusalCode: status === 'pending' ? null : 'queue_full',
            },
          },
        }),
    );
    await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);
    await expect(
      page.getByText('Error workflow is waiting for queue capacity', {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByText(/^Retries until /u)).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`queue-wait-${String(width)}.png`),
      fullPage: true,
    });
    status = 'refused';
    await expect(
      page.getByText('Error workflow did not start', { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(
        /waited 15 minutes for queue capacity, and none came free/u,
      ),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Failed after 2s', exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`queue-refused-${String(width)}.png`),
      fullPage: true,
    });
  });
