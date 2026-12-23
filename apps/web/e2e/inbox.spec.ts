import { expectFitsAndTappable } from './support/accessibility';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import {
  createUserFixture,
  createWorkspaceFixture,
} from '../test/support/fixtures/identity';
import { expect, test, type Page } from './support/fixtures';
import {
  clearSpoken,
  expectFocusOn,
  expectSpoken,
  startScreenReader,
} from './support/screen-reader';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const workspaceId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const importId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const billingId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const runId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const csrfToken = 'csrf-token-for-inbox-browser-tests-12345678901234';
const timestamp = '2026-09-15T10:00:00.000Z';

type Thread = Readonly<{
  id: string;
  noticeKind: 'workflow_failure';
  workflowId: string;
  workflowName: string;
  kind: 'failed' | 'timed_out' | 'outcome_unknown';
  failureDays: [];
  occurrenceCount: number;
  firstOccurredAt: string;
  latestOccurredAt: string;
  latestRunId: string;
  latestFailedStep: null;
  revision: string;
  unread: boolean;
}>;

function thread(workflowId: string, workflowName: string): Thread {
  return {
    id: workflowId,
    noticeKind: 'workflow_failure' as const,
    workflowId,
    workflowName,
    kind: 'failed',
    failureDays: [],
    occurrenceCount: 2,
    firstOccurredAt: '2026-09-15T09:00:00.000000Z',
    latestOccurredAt: '2026-09-15T09:30:00.000000Z',
    latestRunId: runId,
    latestFailedStep: null,
    revision: '7',
    unread: true,
  };
}

/** An operator's workspace whose inbox holds two unread failing workflows. */
async function mockInbox(
  page: Page,
  extraCapabilities: AccessibleWorkspace['capabilities'] = [],
) {
  const state = {
    threads: [
      thread(importId, 'Nightly import'),
      thread(billingId, 'Billing sync'),
    ],
    reads: [] as { workflowId: string; revision: unknown; csrf?: string }[],
  };
  await page
    .context()
    .addCookies([
      { name: 'pertexo_csrf', value: csrfToken, url: 'http://127.0.0.1:4173' },
    ]);
  await page.route('**/v1/users/me', (route) =>
    route.fulfill({
      json: createUserFixture({
        id: userId,
        displayName: 'Workspace Operator',
        createdAt: timestamp,
        updatedAt: timestamp,
      }),
    }),
  );
  await page.route('**/v1/workspaces?**', (route) =>
    route.fulfill({
      json: {
        items: [
          createWorkspaceFixture({
            id: workspaceId,
            role: 'operator',
            capabilities: [
              'workspace:read',
              'workflow:read',
              'notification:read',
              ...extraCapabilities,
            ],
            createdAt: timestamp,
            updatedAt: timestamp,
          }),
        ],
        nextCursor: null,
      },
    }),
  );
  const base = `**/v1/workspaces/${workspaceId}/notifications`;
  await page.route(`${base}/events`, (route) =>
    route.fulfill({
      headers: { 'content-type': 'text/event-stream' },
      body: 'event: inbox.ready\ndata: {"revision":null}\n\n',
    }),
  );
  await page.route(`${base}/summary`, (route) =>
    route.fulfill({
      json: {
        unreadCount: state.threads.filter((item) => item.unread).length,
        revision: '7',
      },
    }),
  );
  await page.route(`${base}?**`, (route) =>
    route.fulfill({
      json: { items: state.threads, nextCursor: null, revision: '7' },
    }),
  );
  await page.route(`${base}/*/read`, async (route) => {
    const request = route.request();
    const workflowId = new URL(request.url()).pathname.split('/').at(-2) ?? '';
    const body = request.postDataJSON() as { revision: unknown };
    state.reads.push({
      workflowId,
      revision: body.revision,
      ...(request.headers()['x-csrf-token'] === undefined
        ? {}
        : { csrf: request.headers()['x-csrf-token'] }),
    });
    state.threads = state.threads.map((item) =>
      item.workflowId === workflowId ? { ...item, unread: false } : item,
    );
    await route.fulfill({
      json: { threadId: workflowId, unread: false, revision: '7' },
    });
  });
  return state;
}

test('shows the unread count and marks a failing workflow read', async ({
  page,
}) => {
  const state = await mockInbox(page);
  await page.goto(`/w/${workspaceId}`);
  const spine = page.getByRole('navigation', { name: 'Workspace' }).first();
  await spine.getByRole('link', { name: 'Inbox, 2 unread' }).click();

  await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();
  const list = page.getByRole('list', { name: 'Notices' });
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(
    list.getByRole('link', { name: 'Nightly import, unread' }),
  ).toHaveAttribute('href', `/w/${workspaceId}/runs/${runId}`);

  await page.getByRole('button', { name: 'Mark Nightly import read' }).click();
  await expect(
    spine.getByRole('link', { name: 'Inbox, 1 unread' }),
  ).toBeVisible();
  expect(state.reads).toEqual([
    { workflowId: importId, revision: '7', csrf: csrfToken },
  ]);
  await expect(
    list.getByRole('link', { name: 'Nightly import', exact: true }),
  ).toBeVisible();
});

test('keeps the notice list in place while an unread filter loads', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockInbox(page);
  const isUnread = (url: string) => {
    const read = new URL(url);
    return (
      read.pathname.endsWith('/notifications') &&
      read.searchParams.get('filter') === 'unread'
    );
  };
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/notifications?**', async (route) => {
    if (isUnread(route.request().url())) await held;
    await route.fallback();
  });
  await page.goto(`/w/${workspaceId}/inbox?filter=all`);
  const notice = page.getByText('Nightly import', { exact: true }).last();
  await expect(notice).toBeVisible();
  const before = await notice.boundingBox();
  const read = page.waitForRequest((request) => isUnread(request.url()));
  await page.getByRole('button', { name: 'Unread', exact: true }).click();
  try {
    await read;
    await expect(notice).toBeVisible();
    await expect(
      page.getByRole('status').filter({ hasText: 'Updating notices' }),
    ).toBeAttached();
    const markRead = page.getByRole('button', {
      name: 'Mark Nightly import read',
    });
    await markRead.focus();
    await expect(markRead).not.toBeFocused();
    expect(await notice.boundingBox()).toEqual(before);
  } finally {
    release();
  }
  await expect(
    page.getByRole('link', { name: 'Nightly import, unread' }),
  ).toBeVisible();
});

test('keeps the inbox usable on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockInbox(page);
  await page.goto(`/w/${workspaceId}/inbox?filter=all`);

  const bar = page.getByRole('navigation', { name: 'Workspace' }).last();
  await expect(
    bar.getByRole('link', { name: 'Inbox, 2 unread' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Billing sync, unread' }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('fits the inbox and its row actions at 360px', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await mockInbox(page);
  await page.goto(`/w/${workspaceId}/inbox?filter=all`);
  const row = page.getByRole('link', { name: 'Billing sync, unread' });
  await expect(row).toBeVisible();
  await expectFitsAndTappable(page);
  // Every control in the list stays on screen, not past its right edge.
  for (const control of await page
    .getByRole('main')
    .getByRole('button')
    .all()) {
    if (!(await control.isVisible())) continue;
    const box = await control.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
  }
  await page.screenshot({
    path: info.outputPath('inbox-360.png'),
    fullPage: true,
  });
});

for (const width of [1280, 390])
  test(`keeps Notices and Requests under one header at ${String(width)}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    // Someone who reads runs gets both views.
    await mockInbox(page, ['run:read']);
    await page.route(
      `**/v1/workspaces/${workspaceId}/pending-tasks?**`,
      (route) =>
        route.fulfill({
          json: { items: [], nextCursor: null, pendingCount: 0 },
        }),
    );
    await page.goto(`/w/${workspaceId}/inbox?filter=all`);
    const views = page.getByRole('navigation', { name: 'Inbox views' });
    await expect(
      views.getByRole('link', { name: 'Notices, 2 unread' }),
    ).toBeVisible();
    const onNotices = await views.boundingBox();
    const listOnNotices = await page
      .getByRole('list', { name: 'Notices' })
      .boundingBox();
    await views.getByRole('link', { name: 'Requests' }).click();
    await expect(
      page.getByText('Nothing is waiting', { exact: true }),
    ).toBeVisible();
    // Switching views moves neither the views nor where the content starts.
    expect(await views.boundingBox()).toEqual(onNotices);
    const content = page.getByText('Nothing is waiting', { exact: true });
    expect((await content.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(
      listOnNotices?.y ?? 0,
    );
  });

for (const width of [375, 1280])
  test(`keeps long failure-alert destinations identifiable at ${String(width)}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockInbox(page);
    const names = [
      'Supplier alert destination',
      'Customer billing destination',
    ];
    await page.route(
      `**/v1/workspaces/${workspaceId}/notifications?**`,
      (route) =>
        route.fulfill({
          json: {
            items: names.map((name, index) => ({
              id: index === 0 ? importId : billingId,
              noticeKind: 'failure_alert_attention',
              subjectId: index === 0 ? importId : billingId,
              name,
              workflowId: null,
              occurrenceCount: 1,
              firstOccurredAt: timestamp.replace('.000Z', '.000000Z'),
              latestOccurredAt: timestamp.replace('.000Z', '.000000Z'),
              limits: [],
              revision: '7',
              unread: true,
            })),
            nextCursor: null,
            revision: '7',
          },
        }),
    );
    await page.goto(`/w/${workspaceId}/inbox?filter=all`);
    for (const name of names) {
      const title = page.getByRole('link', {
        name: `Failure alerts aren’t reaching ${name}`,
        exact: true,
      });
      await expect(title).toBeVisible();
      if (width === 375) {
        const bounds = await title.boundingBox();
        expect(bounds?.width).toBeGreaterThan(180);
        expect(bounds?.height).toBeGreaterThan(30);
      }
      expect(
        await title.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
    }
  });

test('a screen-reader user reaches the inbox and marks a notice read by keyboard', async ({
  page,
}) => {
  const state = await mockInbox(page);
  await page.goto(`/w/${workspaceId}`);
  const spine = page.getByRole('navigation', { name: 'Workspace' }).first();
  await expect(spine).toBeVisible();
  await startScreenReader(page);
  await spine.getByRole('link', { name: 'Inbox, 2 unread' }).focus();
  await expectSpoken(page, /^link, Inbox, 2 unread/u);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Inbox' })).toBeVisible();

  const mark = page.getByRole('button', { name: 'Mark Nightly import read' });
  await mark.focus();
  await clearSpoken(page);
  await page.keyboard.press('Enter');
  await expect(
    spine.getByRole('link', { name: 'Inbox, 1 unread' }),
  ).toBeVisible();
  expect(state.reads).toHaveLength(1);
  // The button is gone; focus is on the notice's own link, which says it
  // is no longer unread.
  await expectFocusOn(page, 'link', 'Nightly import');
  await expectSpoken(page, /^link, Nightly import/u);
});
