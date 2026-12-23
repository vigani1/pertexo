import { temporaryTestPath } from '../../../test/support/temporary-test-path';
import { mkdir } from 'node:fs/promises';
import { expect } from '@playwright/test';
import { test } from '../../support/browser-fixture';
import {
  registerEditorUser,
  createEditorWorkspace,
} from '../../support/ordinary-editor-session';
for (const width of [1280, 375]) {
  test(`audit filters, retention and native CSV at ${String(width)}px`, async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);
    const origin = process.env.PERTEXO_LIVE_MAIL_ORIGIN;
    if (origin === undefined) throw new Error('Mail owner missing');
    await page.setViewportSize({ width, height: 800 });
    await registerEditorUser(page, request, origin, 'Audit owner');
    const workspaceId = await createEditorWorkspace(
      page,
      `Audit qualification ${String(width)}`,
    );
    await page.goto(`/w/${workspaceId}/settings/audit`);
    await expect(
      page.getByRole('heading', { name: 'Audit log', exact: true }),
    ).toBeVisible();
    await page.getByText('Governance settings', { exact: true }).click();
    await expect(page.getByLabel('Keep audit events (days)')).toHaveValue(
      '365',
    );
    await page.getByLabel('Keep audit events (days)').fill('30');
    await page
      .getByRole('button', { name: 'Save retention', exact: true })
      .click();
    await expect(
      page.getByText('Retention saved.', { exact: true }),
    ).toBeVisible();
    // The ledger narrows to one kind of event from the event itself.
    const events = page.getByRole('region', { name: 'Events' });
    const changed = events
      .getByRole('listitem')
      .filter({ hasText: 'changed publishing approval or audit retention' })
      .first();
    await changed.getByText('Details', { exact: true }).click();
    await changed
      .getByRole('button', { name: 'Only this kind of event', exact: true })
      .click();
    await expect(page).toHaveURL(/action=workspace\.governance_changed/u);
    await expect(events.getByRole('listitem')).toHaveCount(1);
    // The event stays open while the ledger narrows around it.
    await expect(events.getByText('30', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: /^When: /u }).click();
    const dates = page.getByRole('dialog', {
      name: 'When it happened',
      exact: true,
    });
    const today = dates.locator('button[aria-current="date"]');
    await today.click();
    await expect(today).toHaveAttribute('aria-pressed', 'true');
    await expect(page).toHaveURL(/[?&]from=/u);
    await page.keyboard.press('Escape');
    await expect(dates).toBeHidden();
    await expect(events.getByRole('listitem')).toHaveCount(1);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export these events' }).click();
    const result = await download;
    expect(result.suggestedFilename()).toBe('audit-log.csv');
    expect(await result.failure()).toBeNull();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      .toBe(true);
    await mkdir(temporaryTestPath('pertexo-audit-screenshots'), {
      recursive: true,
    });
    await page.screenshot({
      path: temporaryTestPath(
        `pertexo-audit-screenshots/audit-${String(width)}.png`,
      ),
      fullPage: true,
    });
    await page.reload();
    await page.getByText('Governance settings', { exact: true }).click();
    await expect(page.getByLabel('Keep audit events (days)')).toHaveValue('30');
  });
}
