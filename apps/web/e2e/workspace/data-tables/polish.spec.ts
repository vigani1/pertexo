import { test, expect } from '../../support/fixtures';
import {
  installEditorRoutes,
  remoteDraft,
  workspace,
  workspaceId,
  addCsrfCookie,
} from '../../workflow-editor/support';

for (const width of [360, 1440])
  test(`empty rows, ordered actions and CSV drops at ${String(width)}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await installEditorRoutes(page, remoteDraft(), {
      accessibleWorkspace: { ...workspace, role: 'owner' },
    });
    await addCsrfCookie(context);
    const id = '10000000-0000-4000-8000-000000000001';
    await page.route(`**/v1/workspaces/${workspaceId}/data-tables`, (route) =>
      route.fulfill({
        json: {
          tables: [
            {
              id,
              name: 'Orders',
              columns: [
                { id: 'name', name: 'name', type: 'text', required: true },
              ],
              keyColumn: null,
              hasRemovedColumns: false,
              rowCount: 0,
              storedBytes: 0,
              revision: 1,
            },
          ],
          quotas: {
            tableLimit: 20,
            columnLimit: 20,
            rowLimit: 10000,
            byteLimit: 52428800,
            tableCount: 1,
            storedBytes: 0,
          },
        },
      }),
    );
    await page.route('**/v1/workspaces/*/data-tables/*/rows/query', (route) =>
      route.fulfill({ json: { rows: [], affected: 0, hasMore: false } }),
    );
    await page.goto(`/w/${workspaceId}/data-tables/${id}`);
    await page.getByRole('button', { name: 'New table', exact: true }).click();
    const create = page.getByRole('dialog', {
      name: 'New data table',
      exact: true,
    });
    const tableName = create.getByRole('textbox', {
      name: 'Table name',
      exact: true,
    });
    await tableName.fill('New orders');
    await expect(tableName).toHaveValue('New orders');
    await create.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(
      page.getByText('No rows yet. Add a row or import CSV to start.'),
    ).toBeVisible();
    await expect(page.getByText('0 rows total')).toBeVisible();
    await expect(page.getByLabel('Value', { exact: true })).toBeHidden();
    const filterTrigger = page.getByRole('button', {
      name: 'Filter',
      exact: true,
    });
    const main = page.getByRole('main');
    const beforeDrawer = await main.evaluate((element) => element.clientWidth);
    if (width === 1440) {
      const nav = page.getByRole('navigation', { name: 'Workspace' });
      const selected = nav.getByRole('link', { name: 'Data tables' });
      const inactive = nav.getByRole('link', { name: 'Workflows' });
      await expect(selected).toHaveAttribute('aria-current', 'page');
      const [selectedColor, inactiveColor] = await Promise.all([
        selected
          .locator('svg')
          .first()
          .evaluate((icon) => getComputedStyle(icon).color),
        inactive
          .locator('svg')
          .first()
          .evaluate((icon) => getComputedStyle(icon).color),
      ]);
      expect(selectedColor).not.toBe(inactiveColor);
    }
    await filterTrigger.click();
    const filter = page.getByRole('dialog', { name: 'Filter rows' });
    const cancelFilter = filter.getByRole('button', {
      name: 'Cancel',
      exact: true,
    });
    const applyFilter = filter.getByRole('button', {
      name: 'Apply filter',
      exact: true,
    });
    await expect(cancelFilter).toBeInViewport();
    await expect(applyFilter).toBeInViewport();
    expect(await main.evaluate((element) => element.clientWidth)).toBe(
      beforeDrawer,
    );
    await cancelFilter.focus();
    await page.keyboard.press('Tab');
    await expect(applyFilter).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(filter).toBeHidden();
    await expect(filterTrigger).toBeFocused();
    await filterTrigger.click();
    await filter.getByLabel('Value', { exact: true }).fill('missing');
    await filter
      .getByRole('button', { name: 'Apply filter', exact: true })
      .click();
    await expect(filter).toBeHidden();
    await expect(
      page.getByText('No rows match this filter. Try a different filter.'),
    ).toBeVisible();
    await expect(page.getByText('0 matching rows')).toBeVisible();
    await page.getByRole('button', { name: 'Add row', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Add row', exact: true });
    const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
    await cancel.focus();
    await page.keyboard.press('Tab');
    await expect(
      dialog.getByRole('button', { name: 'Save row', exact: true }),
    ).toBeFocused();
    await cancel.click();
    await page.getByRole('button', { name: 'Import CSV', exact: true }).click();
    const csv = page.getByRole('dialog', { name: 'Import CSV', exact: true });
    // Built and dropped inside the page: handing Firefox a DataTransfer
    // made in one evaluate to another call crashes its content process.
    await csv.locator('[data-slot="file-drop"]').evaluate((zone) => {
      const data = new DataTransfer();
      data.items.add(
        new File(['name\nAda'], 'orders.csv', { type: 'text/csv' }),
      );
      zone.dispatchEvent(
        new DragEvent('drop', {
          dataTransfer: data,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await expect(csv.getByLabel('Or paste CSV')).toHaveValue('name\nAda');
    await expect(csv.getByText('orders.csv')).toBeVisible();
    await expect(csv.getByText('8 B')).toBeVisible();
    await csv.getByRole('button', { name: 'Cancel', exact: true }).focus();
    await page.keyboard.press('Tab');
    await expect(
      csv.getByRole('button', { name: 'Import rows', exact: true }),
    ).toBeFocused();
  });

test('keeps New data table actions in place on a short mobile screen', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 450 });
  await installEditorRoutes(page, remoteDraft(), {
    accessibleWorkspace: { ...workspace, role: 'owner' },
  });
  await addCsrfCookie(context);
  await page.route(`**/v1/workspaces/${workspaceId}/data-tables`, (route) =>
    route.fulfill({
      json: {
        tables: [],
        quotas: {
          tableLimit: 20,
          columnLimit: 20,
          rowLimit: 10000,
          byteLimit: 52428800,
          tableCount: 0,
          storedBytes: 0,
        },
      },
    }),
  );
  await page.goto(`/w/${workspaceId}/data-tables`);

  const opener = page.getByRole('button', { name: 'New table', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'New data table' });
  const columnNames = dialog.getByRole('textbox', { name: 'Column name' });
  const addColumn = dialog.getByRole('button', { name: 'Add column' });
  await columnNames.last().fill('order_id');
  for (const name of ['customer', 'status', 'region']) {
    await addColumn.click();
    await columnNames.last().fill(name);
  }
  await dialog.getByRole('textbox', { name: 'Table name' }).fill('Orders');

  const cancel = dialog.getByRole('button', { name: 'Cancel', exact: true });
  const create = dialog.getByRole('button', {
    name: 'Create table',
    exact: true,
  });
  const uniqueKey = dialog.getByLabel(/unique key/iu);
  await expect(uniqueKey).not.toBeInViewport();
  await expect(cancel).toBeInViewport({ ratio: 1 });
  await expect(create).toBeInViewport({ ratio: 1 });
  const cancelBounds = await cancel.boundingBox();
  const createBounds = await create.boundingBox();

  await uniqueKey.scrollIntoViewIfNeeded();
  await expect(uniqueKey).toBeInViewport({ ratio: 1 });
  await expect(cancel).toBeInViewport({ ratio: 1 });
  await expect(create).toBeInViewport({ ratio: 1 });
  expect(await cancel.boundingBox()).toEqual(cancelBounds);
  expect(await create.boundingBox()).toEqual(createBounds);

  await cancel.click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});
