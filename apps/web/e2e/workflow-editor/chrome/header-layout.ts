import { expect, type Page } from '@playwright/test';

/** Where the header and its main controls stand. */
export async function measureHeader(page: Page) {
  const header = page.locator('header');
  expect((await header.boundingBox())?.height).toBeLessThanOrEqual(190);
  const controls = [
    header,
    header.getByRole('status'),
    header.getByRole('navigation', { name: 'Workflow sections' }),
    header.getByRole('button', {
      name: 'More workflow actions',
      exact: true,
    }),
    header.getByRole('button', {
      name: /^(Publish v|No publishable changes since v)/u,
    }),
    header.getByRole('button', { name: 'Test and run actions' }),
  ];
  return Promise.all(
    controls.map(async (control) => {
      const box = await control.boundingBox();
      if (box === null) throw new Error('Header control is not visible');
      return box;
    }),
  );
}

/** Every command has its own room: none covers or cuts off another. */
export async function expectCommandsApart(page: Page) {
  const boxes = await page.locator('header').evaluate((header) =>
    Array.from(header.querySelectorAll('button'), (button) => ({
      name: button.getAttribute('aria-label') ?? button.textContent,
      box: button.getBoundingClientRect(),
      cut: Array.from(button.querySelectorAll('span')).some(
        // Text for screen readers alone is one pixel wide on purpose.
        (label) =>
          label.clientWidth > 1 && label.scrollWidth > label.clientWidth + 1,
      ),
    }))
      .filter(({ box }) => box.width > 0)
      .map(({ name, box: { left, right, top, bottom }, cut }) => ({
        name,
        left,
        right,
        top,
        bottom,
        cut,
      })),
  );
  expect(boxes.length).toBeGreaterThan(2);
  for (const [index, box] of boxes.entries()) {
    expect(box.cut, `${box.name} is cut off`).toBe(false);
    for (const other of boxes.slice(index + 1))
      expect(
        box.right <= other.left + 1 ||
          other.right <= box.left + 1 ||
          box.bottom <= other.top + 1 ||
          other.bottom <= box.top + 1,
        `${box.name} covers ${other.name}`,
      ).toBe(true);
  }
}

/** Nothing in the header moved or changed size since the baseline. */
export async function expectSameHeader(
  page: Page,
  baseline: Awaited<ReturnType<typeof measureHeader>>,
) {
  const current = await measureHeader(page);
  for (const [index, box] of current.entries()) {
    const before = baseline[index];
    if (before === undefined) throw new Error('Missing header baseline');
    for (const key of ['x', 'y', 'width', 'height'] as const)
      expect(
        Math.abs(box[key] - before[key]),
        `Header control ${String(index)} ${key}`,
      ).toBeLessThan(1);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
}
