import { expect, type Page } from '../../support/fixtures';

const WORKFLOW_TABS = new Set([
  'triggers',
  'versions-detail',
  'workflow-settings',
  'workflow-runs',
  'workflow-comments',
]);

export async function checkDesignAlignment(
  page: Page,
  name: string,
  width: number,
) {
  if (width < 1280) return;
  await page.evaluate(() => document.fonts.ready);
  if (WORKFLOW_TABS.has(name)) await checkWorkflowHeader(page);
  if (name === 'public-form') {
    const lines = await page
      .getByRole('heading', { name: 'Submit a supplier invoice' })
      .evaluate(
        (heading) =>
          heading.getBoundingClientRect().height /
          Number.parseFloat(getComputedStyle(heading).lineHeight),
      );
    expect(lines).toBeLessThanOrEqual(2.02);
  }
  if (name === 'sign-in') await checkSignIn(page);
  if (name === 'workflows') {
    const search = page.getByRole('searchbox', { name: 'Search workflows' });
    const filters = page.getByRole('group', {
      name: 'Which workflows to show',
    });
    const [input, choices] = await Promise.all([
      search.boundingBox(),
      filters.boundingBox(),
    ]);
    if (input === null || choices === null)
      throw new Error('The workflow search or filters are not visible.');
    expect(input.x).toBeLessThan(choices.x);
    expect(input.y).toBeLessThan(choices.y + choices.height);
  }
}

async function checkWorkflowHeader(page: Page) {
  const title = page.getByRole('heading', {
    name: 'Invoice intake',
    exact: true,
  });
  const navigation = page.getByRole('navigation', {
    name: 'Workflow sections',
  });
  const [identity, tabs] = await Promise.all([
    title.boundingBox(),
    navigation.boundingBox(),
  ]);
  if (identity === null || tabs === null)
    throw new Error(
      'The workflow identity or section navigation is not visible.',
    );
  expect(identity.y).toBeLessThan(tabs.y + tabs.height);
  expect(tabs.y).toBeLessThan(identity.y + identity.height);
  const centerOffset = await navigation.evaluate((nav) => {
    const tabsBox = nav.getBoundingClientRect();
    const header = nav.closest('header')?.getBoundingClientRect();
    if (header === undefined) throw new Error('The workflow bar is missing.');
    return Math.abs(
      tabsBox.x + tabsBox.width / 2 - (header.x + header.width / 2),
    );
  });
  expect(centerOffset).toBeLessThanOrEqual(1);
}

async function checkSignIn(page: Page) {
  const core = page.locator('canvas:visible');
  await expect(core).toHaveCount(1);
  const lens = page.getByRole('heading', { name: 'Sign in to continue' });
  const [orb, title] = await Promise.all([
    core.boundingBox(),
    lens.boundingBox(),
  ]);
  if (orb === null || title === null)
    throw new Error('The sign-in heading or orb is not visible.');
  expect(title.y).toBeLessThan(orb.y + orb.height / 2);
  expect(orb.width).toBeLessThanOrEqual(352);
}
