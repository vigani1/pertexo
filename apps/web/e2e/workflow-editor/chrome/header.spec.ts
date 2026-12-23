import { SAVE_DEBOUNCE_MS } from '../../../src/features/workflow-editor/model/persistence/save-coordinator';
import { temporaryTestPath } from '../../../test/support/temporary-test-path';
import {
  expect,
  test,
  type BrowserContext,
  type Page,
} from '../../support/fixtures';
import { installWorkspaceRoutes } from '../../workspace/weft/fixture';
import { workflowVersionsBody } from '../../workflows/read-projections';
import { openWorkflowAction } from '../actions';
import { mappingGraph } from '../graph';
import {
  expectCommandsApart,
  expectSameHeader,
  measureHeader,
} from './header-layout';
import {
  addCsrfCookie,
  currentEtag,
  definition,
  editorUrl,
  installEditorRoutes,
  manualDefinition,
  remoteDraft,
  workflowId,
  workflowSummary,
  workspaceId,
} from '../support';

for (const width of [390, 768, 1280, 1536]) {
  test(`centers workflow navigation and keeps the bar's height at ${String(width)}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await addCsrfCookie(context);
    await installWorkspaceRoutes(page);
    await page.goto(editorUrl);

    const tabs = page.getByRole('navigation', { name: 'Workflow sections' });
    const heights = new Set<number>();
    for (const name of ['Build', 'Runs', 'Triggers', 'Versions', 'Settings']) {
      const link = tabs.getByRole('link', { name, exact: true });
      if (name !== 'Build') await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await page.evaluate(() => document.fonts.ready);
      const { offset, height } = await tabs.evaluate((navigation) => {
        const header = navigation.closest('header');
        const links = Array.from(navigation.querySelectorAll('a'));
        const first = links.at(0)?.getBoundingClientRect();
        const last = links.at(-1)?.getBoundingClientRect();
        if (header === null || first === undefined || last === undefined)
          throw new Error('Workflow header or links are missing');
        const bar = header.getBoundingClientRect();
        return {
          offset: Math.abs(
            (first.left + last.right) / 2 - (bar.left + bar.width / 2),
          ),
          height: Math.round(bar.height),
        };
      });
      expect(offset, `${name} navigation offset`).toBeLessThan(1);
      heights.add(height);
    }
    // Moving between tabs never moves the panel under the bar.
    expect([...heights]).toHaveLength(1);
  });
}

for (const width of [390, 768]) {
  test(`keeps the canvas framed when opening or closing editor panels at ${String(width)}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await addCsrfCookie(context);
    await installEditorRoutes(page, remoteDraft(mappingGraph()), {
      definitions: [manualDefinition, definition],
    });
    await page.goto(editorUrl);
    const step = page.getByTestId('rf__node-target');
    await step.click();
    const stepPosition = () =>
      step.evaluate(async (element) => {
        // Let the panel resize and canvas framing observer finish.
        for (let frame = 0; frame < 3; frame += 1)
          await new Promise(requestAnimationFrame);
        const { x, y } = element.getBoundingClientRect();
        return { x, y };
      });
    const before = await stepPosition();
    const panels = page.getByRole('navigation', { name: 'Editor panels' });
    for (const [button, panel] of [
      ['Step', 'Step panel'],
      ['Add step', 'Add a step'],
    ] as const) {
      const sheet = page.getByRole('complementary', { name: panel });
      await panels.getByRole('button', { name: button, exact: true }).click();
      await expect(sheet).toBeVisible();
      expect(await stepPosition()).toEqual(before);
      await panels.getByRole('button', { name: 'Canvas', exact: true }).click();
      await expect(sheet).toBeHidden();
      expect(await stepPosition()).toEqual(before);
    }
  });
}

async function openStep(page: Page, width: number) {
  await page.getByTestId('rf__node-target').click();
  if (width < 1024)
    await page
      .getByRole('navigation', { name: 'Editor panels' })
      .getByRole('button', { name: 'Step', exact: true })
      .click();
}
async function exerciseSaveStates(
  page: Page,
  context: BrowserContext,
  width: number,
) {
  await page.setViewportSize({ width, height: 768 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const remote = remoteDraft(mappingGraph());
  await addCsrfCookie(context);
  await installEditorRoutes(page, remote, {
    definitions: [manualDefinition, definition],
  });
  await page.route('**/v1/workspaces/*/workflows/*/presence**', (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ json: { accepted: true } })
      : route.fulfill({
          json: {
            people: [
              {
                userId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
                displayName: 'Discussion owner',
                editing: true,
                dirty: true,
                baseRevision: 1,
                tabCount: 1,
              },
            ],
          },
        }),
  );
  let mode: 'held-failure' | 'uncertain' | 'pass' = 'held-failure';
  let finishFailure!: () => Promise<void>;
  await page.route(
    `**/v1/workspaces/${workspaceId}/workflows/${workflowId}/draft{,?include=graphDigest}`,
    async (route) => {
      if (mode === 'uncertain') return route.abort('failed');
      if (mode !== 'held-failure' || route.request().method() === 'GET')
        return route.fallback();
      await new Promise<void>((resolve) => {
        finishFailure = async () => {
          await route.fulfill({
            status: 503,
            contentType: 'application/problem+json',
            json: {
              type: 'urn:pertexo:problem:internal.unexpected',
              title: 'Save unavailable',
              status: 503,
              code: 'internal.unexpected',
              requestId: 'header-save-outage',
            },
          });
          resolve();
        };
      });
    },
  );
  await page.clock.install();
  await page.goto(editorUrl);
  const header = page.locator('header');
  const status = header.getByRole('status');
  await expect(status).toContainText('Saved');
  await expectCommandsApart(page);
  await openStep(page, width);
  const label = page.getByLabel('Label', { exact: true });
  await expect(label).toBeEditable();
  const baseline = await measureHeader(page);
  // Pin the pause timestamp so browser time cannot overtake it on a slow runner.
  const now = Date.now();
  await page.clock.setFixedTime(now);
  await page.clock.pauseAt(now);
  await page.clock.setSystemTime(now);
  await label.fill('Header edit');
  await expect(status).toContainText('Unsaved');
  await expectSameHeader(page, baseline);
  await page.clock.runFor(SAVE_DEBOUNCE_MS);
  await page.clock.resume();
  await expect(status).toContainText('Saving…');
  await expectSameHeader(page, baseline);
  await expect.poll(() => typeof finishFailure).toBe('function');
  await finishFailure();
  await expect(status).toContainText('Couldn’t save');
  await expectSameHeader(page, baseline);
  mode = 'uncertain';
  await header.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(status).toContainText('Save unconfirmed');
  await expectSameHeader(page, baseline);
  mode = 'pass';
  await header.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(status).toContainText('Saved');
  await expectSameHeader(page, baseline);
  remote.revision += 1;
  await label.fill('Conflicting edit');
  await page.clock.runFor(SAVE_DEBOUNCE_MS);
  await expect(status).toContainText('Changed elsewhere');
  await expectSameHeader(page, baseline);
  await header.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(
    page.getByRole('dialog', { name: 'Your copy and theirs' }),
  ).toBeVisible();
  await page.screenshot({
    path: temporaryTestPath(`pertexo-polish-9-conflict-${String(width)}.png`),
  });
}
for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [320, 360, 375, 390, 768, 1024, 1280, 1440, 1536, 1920]) {
    test(`keeps save states and recovery controls stationary at ${String(width)}px in ${colorScheme}`, async ({
      page,
      context,
    }) => {
      await page.emulateMedia({ colorScheme });
      await exerciseSaveStates(page, context, width);
    });
  }
}
test.describe('touch header', () => {
  test.use({ hasTouch: true });
  test('keeps the phone save and recovery layout stationary with touch targets', async ({
    page,
    context,
  }) => {
    await exerciseSaveStates(page, context, 390);
  });
});
for (const width of [390, 1280]) {
  test(`groups Contract and links Starting to Triggers at ${String(width)}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 768 });
    const remote = remoteDraft(mappingGraph());
    await addCsrfCookie(context);
    await installEditorRoutes(page, remote, {
      definitions: [manualDefinition, definition],
    });
    const versionId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    const root = `**/v1/workspaces/${workspaceId}/workflows/${workflowId}`;
    await page.route(root, (route) =>
      route.fulfill({
        json: {
          workflow: {
            ...workflowSummary('Order intake', versionId).workflow,
            activationStatus: 'activating',
          },
        },
      }),
    );
    await page.route(`${root}/versions?**`, async (route) =>
      route.fulfill({
        json: await workflowVersionsBody(route.request().url(), {
          items: [
            {
              id: versionId,
              workflowId,
              versionNumber: 1,
              graph: remote.graph,
              checksum: `wf:sha256:v2:${'a'.repeat(64)}`,
              publishedAt: '2026-09-14T10:00:00.000Z',
            },
          ],
          nextCursor: null,
        }),
      }),
    );
    await page.route(`${root}/validate`, (route) =>
      route.fulfill({
        json: {
          valid: true,
          issues: [],
          currentPublication: {
            versionId,
            versionNumber: 1,
            matchesDraft: remote.revision === 1,
          },
          compatibility: {
            compatible: true,
            fingerprint: `wf-compat:sha256:${'a'.repeat(64)}`,
            issues: [],
          },
        },
        headers: { etag: currentEtag(remote) },
      }),
    );
    await page.goto(editorUrl);
    const header = page.locator('header');
    const starting = header.getByRole('link', {
      name: 'Starting — check triggers',
      exact: true,
    });
    await expect(starting).toHaveAttribute('href', `${editorUrl}/triggers`);
    await starting.focus();
    await expect(starting).toBeFocused();
    await expect(
      header.getByRole('link', { name: 'Check triggers', exact: true }),
    ).toHaveCount(0);
    await openWorkflowAction(page, 'Workflow contract');
    const contract = page.getByRole('dialog', {
      name: 'Workflow contract',
      exact: true,
    });
    await expect(contract).toBeVisible();
    await contract.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(contract).not.toBeVisible();
    await expect(
      header.getByRole('button', {
        name: 'More workflow actions',
        exact: true,
      }),
    ).toBeFocused();
    await expect(
      header.getByRole('button', {
        name: 'No publishable changes since v1',
        exact: true,
      }),
    ).toBeDisabled();
    await openStep(page, width);
    const baseline = await measureHeader(page);
    await page
      .getByLabel('Value', { exact: true })
      .fill('Changed since publication');
    await expect(
      header.getByRole('button', { name: 'Publish v2', exact: true }),
    ).toBeVisible();
    await expectSameHeader(page, baseline);
    await expect.poll(() => remote.revision).toBe(2);
    await expectSameHeader(page, baseline);
    await page.screenshot({
      path: temporaryTestPath(`pertexo-polish-9-after-${String(width)}.png`),
    });
  });
}
