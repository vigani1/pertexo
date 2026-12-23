import type { Page } from '@playwright/test';
import { expect, test } from '../support/fixtures';
import {
  csrfToken,
  firstRunId,
  installRoutes,
  replayRunId,
  workspaceId,
} from './fixture';

const PAST_MESSAGE_TIME_MS = 5_000;

function shownMessage(page: Page) {
  return page.locator('[data-slot="toast-viewport"]').getByRole('dialog');
}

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
  const message = shownMessage(page);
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

for (const pointer of ['resting', 'moving'] as const) {
  test(`a message under a ${pointer} pointer ${pointer === 'resting' ? 'leaves on time' : 'waits for it to go'}`, async ({
    context,
    page,
  }) => {
    await context.addCookies([
      { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
    ]);
    await page.clock.install();
    await installRoutes(page);
    await page.setViewportSize({ width: 1280, height: 768 });
    let accept = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      accept = resolve;
    });
    await page.route(`**/runs/${firstRunId}/replay`, async (route) => {
      await held;
      await route.fallback();
    });
    await page.goto(`/w/${workspaceId}/runs/${firstRunId}`);
    await page.getByRole('button', { name: 'Replay' }).click();
    const dialog = page.getByRole('dialog', { name: 'Replay this run' });
    await dialog
      .getByLabel('Replay input (JSON)')
      .fill('{"incident":"INC-42"}');
    await dialog.getByRole('button', { name: 'Replay run' }).click();
    // The pointer is already where the message will appear.
    await page.mouse.move(1100, 725);
    accept();
    const message = shownMessage(page);
    await expect(message.locator(':scope:hover')).toHaveCount(1);

    if (pointer === 'moving') {
      await page.mouse.move(1105, 727);
      await page.clock.fastForward(PAST_MESSAGE_TIME_MS);
      await expect(message).toBeVisible();
      await page.mouse.move(400, 300);
    }
    await page.clock.fastForward(PAST_MESSAGE_TIME_MS);
    await expect(message).toBeHidden();
  });
}
