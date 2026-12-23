import { temporaryTestPath } from '../../test/support/temporary-test-path';
import { readCsrfToken } from '../../test/support/browser/csrf';
import './callbacks/journey.case';
import { randomUUID } from 'node:crypto';
import { expect, type APIRequestContext, type Page } from '@playwright/test';
import {
  apiProblemSchema,
  pendingTaskListResponseSchema,
  pendingTaskDecisionResponseSchema,
  workflowRunResponseSchema,
} from '@pertexo/contracts';
import { isolatedPage, test as browserTest } from '../support/browser-fixture';
import {
  registerEditorUser,
  createEditorWorkspace,
} from '../support/ordinary-editor-session';
import {
  createEditorWorkflow,
  publishSingleStep,
  startSingleStep,
} from '../support/authoring/single-step';
import {
  saveApprovalEdit,
  seedApprovalDraft,
} from '../support/authoring/approval-draft';

const test = browserTest.extend<{ decider: Page }>({ decider: isolatedPage });

test('a starter cannot decide; a named viewer approves and rejects real runs through inbox and mobile decisions', async ({
  page,
  decider,
  request,
}) => {
  const mailOrigin = process.env.PERTEXO_LIVE_MAIL_ORIGIN;
  if (mailOrigin === undefined) throw new Error('Owned mail missing');
  await decider.emulateMedia({ reducedMotion: 'reduce' });
  const [{ ownerEmail, workspaceId, workflowPath }, viewerEmail] =
    await Promise.all([
      prepareApprovalWorkflow(page, request, mailOrigin),
      registerEditorUser(decider, request, mailOrigin, 'Approval viewer'),
    ]);
  const inboxPath = `/w/${workspaceId}/inbox?filter=all`;
  const workflowId = workflowPath.split('/').at(-1);
  if (workflowId === undefined) throw new Error('Workflow missing');
  const setup = await request.post(`${mailOrigin}/readonly-setup`, {
    data: { workspaceId, workflowId, ownerEmail, viewerEmail },
  });
  expect(setup.status()).toBe(200);
  const identity = (await setup.json()) as { viewerId: string };
  await seedApprovalDraft(page, workflowPath, identity.viewerId);
  await page.reload();
  await page.getByTestId('rf__node-approval').focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('group', { name: 'Who can decide' }),
  ).toBeVisible();
  await expect(
    page.getByText('Approval viewer', { exact: true }).first(),
  ).toBeVisible();
  await saveApprovalEdit(
    page,
    workflowPath,
    { key: 'instructions', value: '' },
    async () => {
      await page.getByLabel('Instructions', { exact: true }).fill('');
      await page.keyboard.press('Tab');
    },
  );
  await page
    .getByLabel('Instructions', { exact: true })
    .fill('Confirm the request is ready.');
  await page.getByLabel('Request title', { exact: true }).fill('');
  await page.keyboard.press('Tab');
  await expect(
    page.getByText('Enter a title up to 160 characters.', { exact: true }),
  ).toBeVisible();
  await saveApprovalEdit(
    page,
    workflowPath,
    { key: 'title', value: 'Review the request' },
    async () => {
      await page
        .getByLabel('Request title', { exact: true })
        .fill('Review the request ');
      await page.keyboard.press('Tab');
    },
  );
  await Promise.all([
    publishSingleStep(page, workflowPath),
    decider.goto(inboxPath),
  ]);
  for (const [decision, width] of [
    ['approved', 1280],
    ['rejected', 375],
  ] as const) {
    const runId = await startSingleStep(page, {
      review: { Amount: 120, Customer: 'Captured customer', Ready: false },
    });
    await expectRunStatus(page, { workspaceId, runId }, 'waiting');
    const response = await page.request.get(
      `/v1/workspaces/${workspaceId}/pending-tasks?view=all&status=pending&runId=${runId}`,
    );
    expect(response.status(), await response.text()).toBe(200);
    const task = pendingTaskListResponseSchema.parse(await response.json())
      .items[0];
    if (task === undefined) throw new Error('Approval missing');
    expect(task.details).toEqual({
      Amount: 120,
      Customer: 'Captured customer',
      Ready: false,
    });
    const refused = await page.request.post(
      `/v1/workspaces/${workspaceId}/pending-tasks/${task.id}/decide`,
      {
        headers: {
          'x-csrf-token': await readCsrfToken(page),
          'Idempotency-Key': randomUUID(),
        },
        data: { decision },
      },
    );
    expect(refused.status()).toBe(403);
    expect(apiProblemSchema.parse(await refused.json()).code).toBe(
      'pending_task.self_decision',
    );
    await decider.setViewportSize({ width, height: 768 });
    const notices = decider.getByRole('list', {
      name: 'Notices',
      exact: true,
    });
    await expect(
      notices.getByText('Approval waiting', { exact: true }),
    ).toBeVisible();
    await expect(
      notices.getByText('Captured customer', { exact: true }),
    ).toBeVisible();
    await expect(
      notices.getByRole('link', { name: 'Review approval', exact: true }),
    ).toHaveCount(1);
    await notices
      .getByRole('link', { name: 'Review approval', exact: true })
      .click();
    await expect(
      decider.getByRole('heading', {
        name: 'Review the request',
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      decider.getByText('Captured customer', { exact: true }),
    ).toBeVisible();
    expect(
      await decider.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await decider.screenshot({
      path: temporaryTestPath(
        `pertexo-approval-screenshots/${decision}-${String(width)}-before.png`,
      ),
      fullPage: true,
    });
    await decider
      .getByLabel('Comment (optional)', { exact: true })
      .fill('Reviewed in the browser');
    const button = decider.getByRole('button', {
      name: decision === 'approved' ? 'Approve' : 'Reject',
      exact: true,
    });
    await button.focus();
    await decider.keyboard.press('Enter');
    await expect(
      decider.getByRole('heading', {
        name: new RegExp(`Approval viewer ${decision} this request`, 'u'),
      }),
    ).toBeVisible();
    await Promise.all([
      expectRunStatus(decider, { workspaceId, runId }, 'succeeded', page),
      decider.screenshot({
        path: temporaryTestPath(
          `pertexo-approval-screenshots/${decision}-${String(width)}-after.png`,
        ),
        fullPage: true,
      }),
    ]);
    if (decision === 'approved')
      await Promise.all([page.goBack(), decider.goBack()]);
    else await page.goBack();
  }
  await page.setViewportSize({ width: 1280, height: 768 });
  await page.getByTestId('rf__node-approval').focus();
  await page.keyboard.press('Enter');
  await page
    .getByRole('group', { name: 'Who can decide' })
    .getByRole('checkbox', { name: 'owner', exact: true })
    .check();
  await page
    .getByRole('button', {
      name: 'Remove Approval viewer from audience',
      exact: true,
    })
    .click();
  const hint =
    'If you start this run, nobody else in this audience can decide. Allow the starter or choose another member.';
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
  await page.screenshot({
    path: temporaryTestPath(
      'pertexo-approval-screenshots/starter-settings-1280.png',
    ),
    fullPage: true,
  });
  const starter = page.getByRole('checkbox', {
    name: 'Allow the person who started the run to decide',
    exact: true,
  });
  await saveApprovalEdit(
    page,
    workflowPath,
    { key: 'allowStarterToDecide', value: true },
    async () => {
      await starter.focus();
      await page.keyboard.press('Space');
      await expect(starter).toBeChecked();
      await expect(page.getByText(hint, { exact: true })).toHaveCount(0);
    },
  );
  await page.setViewportSize({ width: 375, height: 768 });
  await page
    .getByRole('navigation', { name: 'Editor panels' })
    .getByRole('button', { name: 'Step', exact: true })
    .click();
  await starter.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: temporaryTestPath(
      'pertexo-approval-screenshots/starter-settings-375.png',
    ),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole('button', { name: 'Publish v2', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Publish v2', exact: true })
    .getByRole('button', { name: 'Publish v2', exact: true })
    .click();
  await expect(page.getByText('v2 is live', { exact: true })).toBeVisible();
  const runId = await startSingleStep(page, {
    review: { Amount: 120, Customer: 'Captured customer', Ready: false },
  });
  await expectRunStatus(page, { workspaceId, runId }, 'waiting');
  await page.goto(inboxPath);
  await page
    .getByRole('list', { name: 'Notices', exact: true })
    .getByRole('link', { name: 'Review approval', exact: true })
    .click();
  await page
    .getByLabel('Comment (optional)', { exact: true })
    .fill('Self-approved by configured starter');
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().endsWith('/decide') &&
      response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);
  expect(
    pendingTaskDecisionResponseSchema.parse(await response.json()).task.output,
  ).toMatchObject({ decidedByName: 'Approval owner' });
  await expect(
    page.getByRole('heading', {
      name: /Approval owner approved this request/u,
    }),
  ).toBeVisible();
  await page
    .getByRole('link', { name: 'Review a request', exact: true })
    .click();
  await expectRunStatus(page, { workspaceId, runId }, 'succeeded');
});

async function prepareApprovalWorkflow(
  page: Page,
  request: APIRequestContext,
  mailOrigin: string,
) {
  const ownerEmail = await registerEditorUser(
    page,
    request,
    mailOrigin,
    'Approval owner',
  );
  const workspaceId = await createEditorWorkspace(
    page,
    'Approval qualification',
  );
  const workflowPath = await createEditorWorkflow(
    page,
    workspaceId,
    'Review a request',
  );
  return { ownerEmail, workspaceId, workflowPath };
}

async function expectRunStatus(
  reader: Page,
  { workspaceId, runId }: { workspaceId: string; runId: string },
  status: 'waiting' | 'succeeded',
  livePage = reader,
) {
  if (status === 'waiting')
    await expect(
      livePage.getByText('time limit paused while it waits', { exact: true }),
    ).toBeVisible();
  else
    await expect(
      livePage.getByRole('heading', { name: /^Succeeded(?: in |$)/u }),
    ).toBeVisible();
  const response = await reader.request.get(
    `/v1/workspaces/${workspaceId}/runs/${runId}`,
  );
  expect(response.status()).toBe(200);
  expect(
    workflowRunResponseSchema.parse(await response.json()).run.status,
  ).toBe(status);
}
