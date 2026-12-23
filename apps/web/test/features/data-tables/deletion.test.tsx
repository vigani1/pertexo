import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw/http';
import { expect, it, vi } from 'vitest';
import type { DataTableDefinition } from '@pertexo/contracts';
import { DataTablesPage } from '@/features/data-tables/pages/tables';
import { createApiClient } from '@/lib/api/client';
import { fixtureWorkspace } from '../../support/fixtures/run';
import { mockServer } from '../../support/mock-server';
import { testFetch } from '../../support/render-app';
import { renderInRouter } from '../../support/render-in-router';

const table: DataTableDefinition = {
  id: '01900000-0000-7000-8000-000000000001',
  name: 'Orders',
  revision: 1,
  keyColumn: 'reference',
  hasRemovedColumns: false,
  storedBytes: 1024,
  rowCount: 0,
  columns: [
    { id: 'reference', name: 'reference', type: 'text', required: true },
  ],
};
const quotas = {
  tableLimit: 20,
  columnLimit: 20,
  rowLimit: 10000,
  byteLimit: 52428800,
  tableCount: 1,
  storedBytes: 1024,
};

it('leaves a deleted table without asking the server for its rows again', async () => {
  let deleted = false;
  let readsAfterDeletion = 0;
  mockServer.use(
    http.get('*/v1/workspaces/:workspaceId/data-tables', () =>
      HttpResponse.json({ tables: deleted ? [] : [table], quotas }),
    ),
    http.post(
      '*/v1/workspaces/:workspaceId/data-tables/:tableId/rows/query',
      () => {
        if (deleted) readsAfterDeletion += 1;
        return HttpResponse.json({ rows: [], affected: 0, hasMore: false });
      },
    ),
    http.delete('*/v1/workspaces/:workspaceId/data-tables/:tableId', () => {
      deleted = true;
      return HttpResponse.json({ removed: true });
    }),
  );
  const workspace = fixtureWorkspace(['workspace:read', 'workflow:update']);
  const onOpen = vi.fn();
  renderInRouter(
    <DataTablesPage
      scope={{
        apiClient: createApiClient({
          fetch: testFetch,
          readCsrfToken: () => 'data-table-component-csrf',
        }),
        userId: '01900000-0000-7000-8000-000000000004',
        workspaceId: workspace.id,
      }}
      workspace={workspace}
      tableId={table.id}
      onOpen={onOpen}
    />,
  );
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'More table actions' }),
  );
  await user.click(
    await screen.findByRole('menuitem', { name: 'Delete table' }),
  );
  await user.type(
    await screen.findByLabelText('Type Orders to confirm'),
    'Orders',
  );
  await user.click(screen.getByRole('button', { name: 'Delete table' }));
  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  expect(onOpen).toHaveBeenCalled();
  expect(readsAfterDeletion).toBe(0);
});
