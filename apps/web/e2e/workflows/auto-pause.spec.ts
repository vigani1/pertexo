import { test, expect } from '../support/fixtures';
import {
  installEditorRoutes,
  remoteDraft,
  workspace,
  workspaceId,
  workflowId,
  editorUrl,
  workflowSummary,
} from '../workflow-editor/support';
import { unpausedWorkflowSettings } from '../../test/support/fixtures/auto-pause';
import type { WorkflowAutoPauseSettings } from '@pertexo/contracts';

const csrfToken = 'csrf-auto-pause-browser-tests-123456789012345678901';
const paused: WorkflowAutoPauseSettings = {
  ...unpausedWorkflowSettings,
  pauseState: 'paused',
  pauseRevision: '9007199254740993',
  pausedAt: '2026-09-30T10:00:00Z',
  pauseReason: 'consecutive_failures',
  pausedFailures: 10,
  pausedLastRunId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
};

test('workflow auto-pause settings preserve conflict edits and fresh confirmations; Resume keeps bigint authority', async ({
  page,
  baseURL,
}, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.context().addCookies([
    {
      name: 'pertexo_csrf',
      value: csrfToken,
      url: baseURL ?? 'http://127.0.0.1:4173',
    },
  ]);
  await installEditorRoutes(page, remoteDraft(), {
    accessibleWorkspace: {
      ...workspace,
      capabilities: [
        'workspace:read',
        'workspace:manage',
        'workflow:read',
        'workflow:update',
        'workflow:publish',
      ],
    },
  });
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows/${workflowId}`,
    (route) =>
      route.fulfill({
        json: workflowSummary(
          'Customer onboarding',
          'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        ),
      }),
  );
  let settings: WorkflowAutoPauseSettings = paused;
  const writes: { body: unknown; key: string | undefined }[] = [];
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/auto-pause`,
    async (route) => {
      const request = route.request();
      if (request.method() === 'GET') return route.fulfill({ json: settings });
      expect(request.headers()['x-csrf-token']).toBe(csrfToken);
      writes.push({
        body: request.postDataJSON(),
        key: request.headers()['idempotency-key'],
      });
      if (writes.length === 1) {
        settings = {
          ...settings,
          thresholdOverride: 12,
          effectiveThreshold: 12,
          settingsRevision: 2,
        };
        return route.fulfill({
          status: 409,
          contentType: 'application/problem+json',
          json: {
            type: 'https://api.pertexo.test/problems/workflow.auto_pause_settings_conflict',
            title: 'Settings conflict',
            status: 409,
            code: 'workflow.auto_pause_settings_conflict',
            requestId: 'browser-autopause-conflict',
            currentSettingsRevision: 2,
          },
        });
      }
      settings = {
        ...settings,
        thresholdOverride: 5,
        effectiveThreshold: 5,
        settingsRevision: settings.settingsRevision + 1,
      };
      if (writes.length === 2) return route.abort('failed');
      return route.fulfill({ json: { settings, replayed: false } });
    },
  );
  let workspaceSettings = { threshold: 10, revision: 1 };
  await page.route(
    `**/v1/workspaces/${workspaceId}/auto-pause`,
    async (route) => {
      if (route.request().method() === 'GET')
        return route.fulfill({ json: workspaceSettings });
      expect(route.request().postDataJSON()).toEqual({
        threshold: 15,
        expectedRevision: 1,
      });
      workspaceSettings = { threshold: 15, revision: 2 };
      settings = { ...settings, workspaceThreshold: 15 };
      return route.fulfill({
        json: { settings: workspaceSettings, replayed: false },
      });
    },
  );
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/resume`,
    async (route) => {
      expect(route.request().headers()['x-csrf-token']).toBe(csrfToken);
      expect(route.request().postDataJSON()).toEqual({
        expectedPauseRevision: '9007199254740993',
      });
      settings = {
        ...unpausedWorkflowSettings,
        pauseRevision: '9007199254740994',
      };
      return route.fulfill({ json: { settings: paused, replayed: true } });
    },
  );
  await page.route('**/failure-notification-destinations', (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route('**/failure-notification-policy', (route) =>
    route.fulfill({ json: { destination: null } }),
  );
  await page.route('**/versions?**', (route) =>
    route.fulfill({ json: { items: [], nextCursor: null } }),
  );
  await page.goto(`${editorUrl}/settings`);
  await expect(
    page.getByRole('link', {
      name: 'Run that triggered the pause',
      exact: true,
    }),
  ).toHaveAttribute('href', `/w/${workspaceId}/runs/${paused.pausedLastRunId}`);

  await expect(page.getByText('Workflow triggers are paused')).toBeVisible();
  const autoPause = page.getByRole('region', { name: 'Automatic pause' });
  const threshold = page.getByRole('textbox', {
    name: 'Pause after failures in a row',
  });
  await threshold.fill('5');
  await page.getByRole('button', { name: 'Save auto-pause rule' }).click();
  await expect(page.getByText(/Your edits are kept/u)).toBeVisible();
  await expect(threshold).toHaveValue('5');
  await expect(
    autoPause.getByText(/pause after 12 failures in a row/u),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Save auto-pause rule' }).click();
  await expect(page.getByText(/couldn’t confirm/u)).toBeVisible();
  await page.getByRole('button', { name: 'Save auto-pause rule' }).click();
  await expect(page.getByText('Auto-pause settings saved')).toBeVisible();
  expect(writes).toHaveLength(3);
  expect(writes[1]?.key).not.toEqual(writes[2]?.key);
  expect(writes[2]?.body).toEqual({
    enabled: true,
    thresholdOverride: 5,
    expectedSettingsRevision: 3,
  });
  expect(writes[1]?.body).toEqual({
    enabled: true,
    thresholdOverride: 5,
    expectedSettingsRevision: 2,
  });
  // The workspace's own default is set in one place, its General settings.
  await page.goto(`/w/${workspaceId}/settings`);
  await page.getByRole('textbox', { name: 'Workspace default' }).fill('15');
  await page.getByRole('button', { name: 'Save workspace default' }).click();
  await expect(
    page.getByText('Workspace auto-pause default saved'),
  ).toBeVisible();
  // The workflow's own rule now offers the new default.
  await page.goto(`${editorUrl}/settings`);
  await expect(
    page.getByText(/Leave blank for the workspace default, 15/u),
  ).toBeVisible();
  await page.evaluate(() => {
    window.scrollTo(0, 0);
  });
  await page.screenshot({
    path: testInfo.outputPath('auto-pause-settings.png'),
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Resume triggers' }).click();
  await expect(page.getByText('Workflow triggers resumed')).toBeVisible();
  await expect(
    page.getByText('Triggers you turned off stay off.'),
  ).toBeVisible();
  await expect(page.getByText('Workflow triggers are paused')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('workflow auto-pause banner stays usable in the narrow Build view without permission to resume', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await installEditorRoutes(page, remoteDraft(), {
    accessibleWorkspace: {
      ...workspace,
      role: 'viewer',
      capabilities: ['workspace:read', 'workflow:read'],
    },
  });
  await page.route('**/auto-pause', (route) => route.fulfill({ json: paused }));
  await page.goto(editorUrl);
  await expect(page.getByText('Workflow triggers are paused')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Resume triggers' }),
  ).toHaveCount(0);
  await expect(
    page.getByText('A workflow editor can resume these triggers.'),
  ).toBeVisible();
  const bounds = await page
    .getByText('Workflow triggers are paused')
    .boundingBox();
  expect(bounds?.x).toBeGreaterThanOrEqual(0);
  expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: testInfo.outputPath('auto-pause-build-mobile.png'),
    fullPage: true,
  });
});

for (const width of [1280, 375])
  test(`keeps a failed pause-state read compact and still at ${String(width)}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await installEditorRoutes(page, remoteDraft());
    let answer: 'fail' | 'hold' | 'ok' = 'fail';
    let release: () => void = () => undefined;
    await page.route('**/auto-pause', async (route) => {
      if (answer === 'fail')
        return route.fulfill({
          status: 503,
          contentType: 'application/problem+json',
          json: {
            type: 'urn:pertexo:problem:internal.unexpected',
            title: 'Try again',
            status: 503,
            code: 'internal.unexpected',
            requestId: 'pause-read',
          },
        });
      if (answer === 'hold')
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      return route.fulfill({ json: unpausedWorkflowSettings });
    });
    await page.goto(`${editorUrl}/runs`);
    const floating = page
      .getByRole('status')
      .filter({ hasText: 'Couldn’t check if triggers are paused.' });
    await expect(floating).toBeVisible();
    // On a tab it takes no room, and nothing lies over it.
    const surface = page.locator('[data-workflow-hub-surface]');
    const header = await page.locator('header').boundingBox();
    const panel = await surface.boundingBox();
    expect((panel?.y ?? 0) - (header?.y ?? 0) - (header?.height ?? 0)).toBe(12);
    await floating.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(floating).toBeVisible();

    await page.goto(editorUrl);
    const tools = page.getByRole('toolbar', { name: 'Canvas tools' });
    await expect(tools).toBeVisible();
    const line = page
      .getByRole('status')
      .filter({ hasText: 'Couldn’t check if triggers are paused.' })
      // The innermost: a phone's editor wraps its panels in a live region.
      .last();
    await expect(line).toBeVisible();
    // A background read, not a failure of the person's work.
    await expect(page.getByRole('alert')).toHaveCount(0);
    const at = async () => (await tools.boundingBox())?.y;
    const failing = await at();
    await page.screenshot({
      path: testInfo.outputPath(`pause-read-${String(width)}.png`),
    });
    const box = await line.boundingBox();
    const toolbar = await page
      .getByRole('toolbar', { name: 'Canvas toolbar', exact: true })
      .boundingBox();
    if (box === null || toolbar === null)
      throw new Error('Missing canvas controls');
    // The Retry target sets the notice's height on a phone.
    expect(box.height).toBeLessThanOrEqual(width < 640 ? 56 : 40);
    // The notice floats above the canvas and clears the bottom toolbar.
    expect(box.y + box.height).toBeLessThanOrEqual(toolbar.y);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    answer = 'hold';
    await line.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(
      line.getByRole('button', { name: 'Checking…' }),
    ).toBeDisabled();
    expect((await line.boundingBox())?.width).toBe(box.width);
    expect(await at()).toBe(failing);
    answer = 'ok';
    release();
    await expect(line).toHaveCount(0);
    expect(await at()).toBe(failing);
  });
