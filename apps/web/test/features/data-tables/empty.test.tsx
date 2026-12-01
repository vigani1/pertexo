import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import type { DataTableDefinition } from '@pertexo/contracts';
import { RowsGrid } from '@/features/data-tables/components/rows/row-grid';
import { TableList } from '@/features/data-tables/components/overview';

const table: DataTableDefinition = {
  id: '01900000-0000-7000-8000-000000000001',
  name: 'Orders',
  revision: 1,
  keyColumn: null,
  hasRemovedColumns: false,
  storedBytes: 0,
  rowCount: 0,
  columns: [],
};
const noop = () => undefined;
it('gives editors a create action inside the empty table collection', () => {
  const create = vi.fn();
  render(
    <TableList
      tables={[]}
      quotas={undefined}
      selectedId={undefined}
      workspaceId="workspace"
      onCreate={create}
    />,
  );
  expect(screen.getByRole('heading', { name: 'No tables yet' })).toBeVisible();
  expect(screen.getByText(/Create a table to keep orders/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'New table' }));
  expect(create).toHaveBeenCalledOnce();
});
it('explains the empty table collection to people without create access', () => {
  render(
    <TableList
      tables={[]}
      quotas={undefined}
      selectedId={undefined}
      workspaceId="workspace"
    />,
  );
  expect(
    screen.getByText(/Tables your team creates appear here/),
  ).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'New table' }),
  ).not.toBeInTheDocument();
});
it('distinguishes empty tables, filters and an empty page after rows disappear', () => {
  const props = {
    table,
    page: { rows: [], affected: 0, hasMore: false },
    pending: false,
    editable: true,
    locked: false,
    onEdit: noop,
    onDelete: noop,
  };
  const { rerender } = render(<RowsGrid {...props} filtered={false} />);
  expect(
    screen.getByText('No rows yet. Add a row or import CSV to start.'),
  ).toBeVisible();
  rerender(<RowsGrid {...props} filtered />);
  expect(
    screen.getByText('No rows match this filter. Try a different filter.'),
  ).toBeVisible();
  rerender(
    <RowsGrid {...props} table={{ ...table, rowCount: 3 }} filtered={false} />,
  );
  expect(screen.getByText(/No rows on this page/)).toBeVisible();
});
