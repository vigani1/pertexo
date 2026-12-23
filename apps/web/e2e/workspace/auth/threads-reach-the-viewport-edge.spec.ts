import { expect, test } from '../../support/fixtures';
import { mockIdentity } from './fixture';

test('sign-in threads reach the viewport edge on a wide display', async ({
  page,
}) => {
  await page.setViewportSize({ width: 2400, height: 1000 });
  await mockIdentity(page, { authenticated: false });
  await page.goto('/login');
  await expect(
    page.getByRole('button', { name: 'Sign in', exact: true }),
  ).toBeVisible();

  const threads = page.locator('path[vector-effect="non-scaling-stroke"]');
  await expect(threads.first()).toBeVisible();
  const starts = await threads.evaluateAll((paths: SVGPathElement[]) =>
    paths
      .map((path) =>
        path
          .getPointAtLength(0)
          .matrixTransform(path.getScreenCTM() ?? undefined),
      )
      .map((point) => point.x),
  );

  expect(Math.max(...starts.map(Math.abs))).toBeLessThanOrEqual(1);
});
