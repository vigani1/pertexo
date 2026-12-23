import { connectionId, workspaceId } from './fixture';

import { expect, test } from '../support/fixtures';

// A missing screen is a failure at once, not a timeout, which test.fail wouldn't accept.
test.use({ actionTimeout: 5_000 });

// The landing tries to close its tab. Browsers refuse that for a tab the
// person opened, so it stays and says how consent went; Playwright's Firefox
// lets any script close its page, so the refusal is put back here.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.close = () => undefined;
  });
});

const landing = (query: string) => `/connections/oauth2/finished?${query}`;
const named = `workspaceId=${workspaceId}&connectionId=${connectionId}`;

// Landing page table: each result's text, exactly as written.
for (const [result, text] of [
  ['connected', 'You can close this tab.'],
  ['denied', "You didn't allow access. Nothing changed."],
  [
    'token_refused',
    "The service refused the sign-in. Check the client ID, secret and token URL. If they're right, try sending them in the request body.",
  ],
  [
    'provider_unavailable',
    "The service didn't answer. Try again in a few minutes.",
  ],
] as const)
  test(`landing: ${result} says so and links to the connection`, async ({
    page,
  }) => {
    await page.goto(landing(`result=${result}&${named}`));
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /connection/iu }),
    ).toHaveAttribute(
      'href',
      new RegExp(`/w/${workspaceId}/connections.*${connectionId}`, 'u'),
    );
  });

test('landing: gives the consent outcome a heading and a phone-sized next action', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(landing(`result=connected&${named}`));
  await expect(
    page.getByRole('heading', { level: 1, name: 'Connection authorized' }),
  ).toBeVisible();
  const link = page.getByRole('link', { name: 'Open this connection' });
  expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(40);
});

// Landing page table, S7: invalid names no connection, so nothing to link to.
test('landing: invalid says so, with no connection link', async ({ page }) => {
  await page.goto(landing('result=invalid'));
  await expect(
    page.getByRole('heading', { name: 'This sign-in link doesn’t work' }),
  ).toBeVisible();
  await expect(
    page.getByText('It’s no longer valid. Start again from Connections.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /connection/iu })).toHaveCount(0);
});

// Landing page: public, reads no data. A signed-out browser, and no API call at all.
test('landing: is public and reads no data', async ({ page }) => {
  const called: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/v1/'))
      called.push(request.url());
  });
  await page.goto(landing(`result=connected&${named}`));
  await expect(
    page.getByText('You can close this tab.', { exact: true }),
  ).toBeVisible();
  expect(called).toEqual([]);
});

// Landing page: anything else in the address is the invalid page.
test('landing: an unknown result reads as invalid', async ({ page }) => {
  await page.goto(landing('result=hacked'));
  await expect(
    page.getByRole('heading', { name: 'This sign-in link doesn’t work' }),
  ).toBeVisible();
  await expect(
    page.getByText('It’s no longer valid. Start again from Connections.', {
      exact: true,
    }),
  ).toBeVisible();
});

// Landing page: posts to the channel and tries to close itself.
test('landing: tells the channel and tries to close', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: unknown[] = [];
    (window as unknown as { seen: unknown[] }).seen = seen;
    new BroadcastChannel('pertexo.connections.oauth2').onmessage = (event) => {
      seen.push(event.data);
    };
    window.close = () => {
      seen.push('closed');
    };
  });
  await page.goto(landing(`result=connected&${named}`));
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { seen: unknown[] }).seen),
    )
    .toContain('closed');
  const seen = await page.evaluate(
    () => (window as unknown as { seen: unknown[] }).seen,
  );
  expect(seen.length).toBeGreaterThan(1);
});
