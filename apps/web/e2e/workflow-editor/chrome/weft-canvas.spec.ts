import { mkdir } from 'node:fs/promises';
import { WORKFLOW_FAILURE_PORT } from '@pertexo/workflow-model';
import { expect, test, type Page } from '../../support/fixtures';
import { installAssistantProposal } from '../../workspace/core-flow-assistant-fixture';
import { installAgentRun, task } from './weft-agent-fixture';
import {
  installCoreFlowRoutes,
  liveRunId,
} from '../../workspace/core-flow-layout-fixture';
import {
  addCsrfCookie,
  editorUrl,
  installEditorRoutes,
  manualDefinition,
  remoteDraft,
} from '../support';
import { openAssistant } from '../actions';

const screenshots = process.env.PERTEXO_CANVAS_SHOTS;
const viewports = [
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 1366 },
  { width: 1024, height: 768 },
  { width: 1280, height: 900 },
  { width: 1440, height: 900 },
];

async function checkCanvas(page: Page, board: string, theme: string) {
  const canvas = page.getByRole('region', { name: 'Workflow canvas' });
  await expect(canvas).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  if (screenshots === undefined) return;
  await mkdir(screenshots, { recursive: true });
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: `${screenshots}/${board}-${String(page.viewportSize()?.width)}x${String(page.viewportSize()?.height)}-${theme}.png`,
    fullPage: true,
  });
}

async function expectBranchInFrame(
  page: Page,
  steps = ['intake', 'erp', 'receipt'],
) {
  for (const step of steps) {
    const node = page.getByTestId(`rf__node-${step}`);
    await expect
      .poll(() =>
        node.evaluate((element) => {
          const canvas = element.closest('[data-workflow-canvas]');
          if (canvas === null) return false;
          const frame = canvas.getBoundingClientRect();
          const rect = element.getBoundingClientRect();
          return (
            rect.left >= frame.left &&
            rect.right <= frame.right &&
            rect.top >= frame.top &&
            rect.bottom <= frame.bottom
          );
        }),
      )
      .toBe(true);
  }
}

for (const viewport of screenshots === undefined
  ? [viewports[0], viewports[1], viewports[3], viewports[5]]
  : viewports) {
  if (viewport === undefined) continue;
  for (const theme of screenshots === undefined
    ? (['dark'] as const)
    : (['dark', 'light'] as const)) {
    test.describe(`Weft Build at ${String(viewport.width)}x${String(viewport.height)} in ${theme}`, () => {
      test.beforeEach(async ({ page, context }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme: theme });
        await addCsrfCookie(context);
      });

      if (screenshots !== undefined)
        test('shows the empty canvas', async ({ page }) => {
          await installEditorRoutes(page, remoteDraft(), {
            definitions: [manualDefinition],
          });
          await page.goto(editorUrl);
          await checkCanvas(page, 'build-empty', theme);
        });

      test('keeps the canvas and selected step accessible', async ({
        page,
      }) => {
        await installCoreFlowRoutes(page);
        await page.goto(editorUrl);
        await expect(page.getByTestId('rf__node-intake')).toBeInViewport();
        await checkCanvas(page, 'build', theme);
        const step = page.getByTestId('rf__node-over');
        await step.press('Enter');
        if (viewport.width < 1024) {
          await page.getByRole('button', { name: 'Step', exact: true }).click();
        }
        const inspector = page.getByRole('complementary', {
          name: 'Step panel',
        });
        await expect(
          inspector.getByRole('textbox', { name: 'Label', exact: true }),
        ).toHaveValue('Over 5,000?');
        await expect(step).toBeInViewport();
        await checkCanvas(page, 'build-step', theme);
      });

      test('shows the current step and its actual run order', async ({
        page,
      }) => {
        await installCoreFlowRoutes(page, { live: true });
        await page.goto(editorUrl);
        await expect(page.getByText('Now at Post to ERP')).toBeVisible();
        const links = page.getByRole('region', { name: 'Workflow canvas' });
        const live = links.getByLabel(
          /Over 5,000.*to Post to ERP, live route/u,
        );
        const quiet = links.getByLabel(/Finance approval.*to Post to ERP$/u);
        const taken = links.getByLabel(
          /Check payload.*to Over 5,000.*, route taken/u,
        );
        const path = '.react-flow__edge-path';
        await expect(live.locator(path)).toHaveCSS('stroke-width', '2px');
        await expect(taken.locator(path)).toHaveCSS('stroke-width', '2px');
        await expect(quiet.locator(path)).toHaveCSS('stroke-width', '1.6px');
        await expect(live.locator('.workflow-transfer-marker')).toHaveCount(0);
        await expect(page.getByText('Step 4', { exact: true })).toBeVisible();
        await expect(page.getByText(/Live run started/u)).toBeVisible();
        await expect(
          page.getByRole('button', { name: 'Stop', exact: true }),
        ).toBeVisible();
        if (viewport.width >= 768) await expectBranchInFrame(page);
        await checkCanvas(page, 'build-live', theme);
        if (viewport.width === 768) {
          const current = page.getByTestId('rf__node-erp');
          const overviewWidth = (await current.boundingBox())?.width ?? 0;
          await page
            .getByRole('button', { name: 'Focus current step' })
            .click();
          await expectBranchInFrame(page, ['erp']);
          await expect
            .poll(async () => (await current.boundingBox())?.width ?? 0)
            .toBeGreaterThan(overviewWidth);
          await checkCanvas(page, 'build-live-focused', theme);
          await page
            .getByRole('button', { name: 'Zoom in', exact: true })
            .click();
          await page
            .getByRole('button', { name: 'Fit workflow to screen' })
            .click();
          await expectBranchInFrame(page);
        }
      });

      test('draws the assistant proposal and clears it on discard', async ({
        page,
      }) => {
        await installCoreFlowRoutes(page);
        await installAssistantProposal(page);
        await page.goto(editorUrl);
        await openAssistant(page);
        const panel = page.getByRole('complementary', { name: 'Assistant' });
        await panel
          .getByLabel('What should the workflow do?')
          .fill('If the receipt email fails, post a Slack message.');
        await panel.getByRole('button', { name: 'Send to model' }).click();
        await expect(
          panel.getByText('Update the workflow steps.', { exact: true }),
        ).toBeInViewport();
        if (viewport.width === 390)
          await expect(
            panel.getByRole('heading', { name: 'Links added' }),
          ).toBeInViewport();
        const proposed = page.getByTestId('rf__node-slack');
        await expect(proposed).toContainText('Proposed step');
        const link = page.getByTestId(
          `rf__edge-receipt-${WORKFLOW_FAILURE_PORT}-slack`,
        );
        await expect(link).toBeAttached();
        await expect(
          page.getByText('on failure', { exact: true }).first(),
        ).toBeAttached();
        await expect(
          panel.getByRole('button', { name: 'Apply to draft' }),
        ).toBeInViewport();
        await checkCanvas(page, 'build-assistant', theme);
        await panel
          .getByRole('button', { name: 'Discard', exact: true })
          .click();
        await expect(proposed).toHaveCount(0);
        await expect(
          page.getByTestId(`rf__edge-receipt-${WORKFLOW_FAILURE_PORT}-slack`),
        ).toHaveCount(0);
      });

      test('shows the agent task first and opens its input mappings', async ({
        page,
      }) => {
        await installAgentRun(page);
        await page.goto(editorUrl);
        const step = page.getByTestId('rf__node-reply');
        await step.press('Enter');
        if (viewport.width < 1024) {
          await page.getByRole('button', { name: 'Step', exact: true }).click();
        }
        const inspector = page.getByRole('complementary', {
          name: 'Step panel',
        });
        await expect(
          inspector.getByRole('heading', { name: 'Task', exact: true }),
        ).toBeVisible();
        await expect(inspector.getByText(task, { exact: true })).toBeAttached();
        await expect(inspector.getByLabel('Last run output')).toBeAttached();
        await expect(
          inspector.getByText('Last run: Succeeded', { exact: true }),
        ).toBeAttached();
        await expect(
          inspector
            .getByRole('region', { name: 'Last run' })
            .getByText(/3 tool calls.*1,240 tokens/u),
        ).toBeAttached();
        await checkCanvas(page, 'build-ai-steps', theme);
        await inspector.getByRole('button', { name: 'Edit in Inputs' }).click();
        await expect(
          inspector.getByRole('tab', { name: 'Inputs', exact: true }),
        ).toHaveAttribute('aria-selected', 'true');
      });
    });
  }
}

test('the phone hub keeps identity and commands above the tabs and fits from the canvas top', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await addCsrfCookie(context);
  await installCoreFlowRoutes(page);
  await page.goto(editorUrl);

  const back = page.getByRole('link', { name: 'Back to workflows' });
  const run = page.getByRole('button', { name: 'Test and run actions' });
  const tabs = page.getByRole('navigation', { name: 'Workflow sections' });
  const fit = page.getByRole('button', { name: 'Fit workflow to screen' });
  await expect(page.getByTestId('rf__node-intake')).toBeInViewport();
  await expect(fit).toHaveCount(1);
  const title = page.getByRole('heading', {
    name: 'Invoice intake',
    exact: true,
  });
  await expect(title).toBeVisible();
  const saved = page.getByText(/^Saved/u).first();
  await expect(saved).toBeVisible();
  expect(
    await saved.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  expect(
    await title.evaluate(
      (heading) => heading.scrollWidth <= heading.clientWidth,
    ),
  ).toBe(true);
  const [identity, actions, navigation, fitButton] = await Promise.all(
    [back, run, tabs, fit].map((control) => control.boundingBox()),
  );
  if (
    identity == null ||
    actions == null ||
    navigation == null ||
    fitButton == null
  )
    throw new Error('The two header rows and Fit must be visible');
  expect(actions.y).toBeLessThan(identity.y + identity.height);
  expect(navigation.y).toBeGreaterThan(actions.y);
  expect(fitButton.y).toBeGreaterThanOrEqual(navigation.y + navigation.height);
  expect(fitButton.y).toBeLessThan(navigation.y + navigation.height + 32);
  expect(fitButton.x + fitButton.width).toBeGreaterThan(370);

  const zoom = page.getByRole('status', { name: 'Zoom' });
  const previous = await zoom.textContent();
  await fit.click();
  await expect(zoom).not.toHaveText(previous ?? '');
});

test('stops the current run through the standard cancellation command', async ({
  page,
  context,
}) => {
  await addCsrfCookie(context);
  await installCoreFlowRoutes(page, { live: true });
  await page.goto(editorUrl);
  const stop = page.getByRole('button', { name: 'Stop', exact: true });
  await stop.click();
  const confirmation = page.getByRole('dialog', { name: 'Cancel this run?' });
  await expect(
    confirmation.getByText(/already finished aren’t undone/u),
  ).toBeVisible();
  await confirmation.getByRole('button', { name: 'Keep running' }).click();
  await expect(stop).toBeFocused();
  await stop.click();
  const sent = page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      request.url().endsWith(`/runs/${liveRunId}/cancel`),
  );
  await confirmation.getByRole('button', { name: 'Cancel run' }).click();
  expect((await sent).postDataJSON()).toEqual({
    reason: 'Canceled from the canvas',
  });
  await expect(page.getByText('Stopping…', { exact: true })).toBeVisible();
  await expect(stop).toHaveCount(0);
});

test('shows progress without Stop when run cancellation is unavailable', async ({
  page,
  context,
}) => {
  await addCsrfCookie(context);
  await installCoreFlowRoutes(page, { live: true, canStop: false });
  await page.goto(editorUrl);
  await expect(page.getByText('Now at Post to ERP')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Stop', exact: true }),
  ).toHaveCount(0);
});
