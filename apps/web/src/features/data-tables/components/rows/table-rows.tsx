import { QueryView } from '@/components/patterns/states/query-view';
import { readAccessLost, shownData } from '@/lib/api/error-copy';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { DataTableDefinition } from '@pertexo/contracts';
import type { DataTableQuery, DataTableRow } from '@pertexo/node-sdk';
import { ConfirmDialog } from '@/components/patterns/actions/confirm-dialog';
import { tableCellText } from '../../model/values';
import { useTableCommand } from '../../data/tables.mutations';
import type { TableScope, TableCommand } from '../../data/tables.api';
import { tableRowsQuery } from '../../data/tables.queries';
import { TableRowEditor } from '../row-editor';
import { ImportTableCsv } from '../import';
import { TableCommandFeedback } from '../command-feedback';
import { RowsToolbar } from './toolbar';
import { RowsGrid } from './row-grid';
import { RowsPager } from './row-pager';

type RowEdit = Readonly<{ row?: DataTableRow; table: DataTableDefinition }>;

export function DataTableRows({
  scope,
  table,
  editable,
}: Readonly<{
  scope: TableScope;
  table: DataTableDefinition;
  editable: boolean;
}>) {
  const [query, setQuery] = useState<DataTableQuery>({
    filters: [],
    limit: 50,
    offset: 0,
  });
  const [editing, setEditing] = useState<RowEdit>();
  const [importing, setImporting] = useState(false);
  const [removing, setRemoving] = useState<DataTableRow>();
  const rows = useQuery(tableRowsQuery(scope, table.id, query));
  const command = useTableCommand(scope, (body: TableCommand) => body, {
    action: 'deleting this row',
  });
  function deleteRow(row: DataTableRow) {
    void command.send({
      kind: 'write',
      tableId: table.id,
      body: {
        command: {
          operation: 'delete',
          table: table.name,
          query: {
            filters: [],
            limit: 100,
            offset: 0,
          },
        },
        rowId: row.id,
        expectedRevision: row.revision,
      },
    });
  }
  const updating = rows.isPlaceholderData;
  const locked = command.pending || command.uncertain || updating;
  // Rows a refresh says are no longer readable leave the grid.
  const page = shownData(rows);
  const shown = page?.rows.length ?? 0;
  return (
    <div className="grid min-w-0 gap-3">
      <RowsToolbar
        scope={scope}
        table={table}
        query={query}
        onChange={setQuery}
        refreshing={rows.isFetching}
        onRefresh={() => void rows.refetch()}
        editable={editable}
        onCreate={{
          importCsv: () => {
            setImporting(true);
          },
          addRow: () => {
            setEditing({ table });
          },
        }}
      />
      <TableCommandFeedback command={command} />
      <QueryView query={rows} resource="Rows" loading={null} />
      <div className="min-w-0 overflow-hidden rounded-lg border border-border">
        {/* Relative keeps hidden labels inside the scroller, not past the page. */}
        <RowsGrid
          table={table}
          page={page}
          filtered={query.filters.length > 0}
          pending={rows.isPending}
          updating={updating}
          editable={editable}
          locked={locked}
          onEdit={(row) => {
            setEditing({ row, table });
          }}
          onDelete={setRemoving}
        />
        {/* The grid's own footer: where you are on the left, paging right. */}
        <RowsPager
          table={table}
          query={query}
          shown={shown}
          pending={rows.isPending}
          updating={updating}
          hasMore={page?.hasMore ?? false}
          onPrevious={() => {
            setQuery((current) => ({
              ...current,
              offset: Math.max(0, current.offset - current.limit),
            }));
          }}
          onNext={() => {
            setQuery((current) => ({
              ...current,
              offset: current.offset + current.limit,
            }));
          }}
        />
      </div>
      <ConfirmDialog
        state={{
          open: removing !== undefined,
          onOpenChange: () => {
            setRemoving(undefined);
          },
          locked: false,
        }}
        title="Delete this row?"
        description={`${rowName(table, removing)} leaves ${table.name} for good. Workflows that look it up won’t find it.`}
        onSubmit={() => {
          if (removing !== undefined) deleteRow(removing);
          setRemoving(undefined);
        }}
        actions={{
          cancel: { kind: 'close', label: 'Cancel', variant: 'ghost' },
          confirm: {
            label: 'Delete row',
            type: 'submit',
            variant: 'destructive',
            pending: command.pending,
            pendingLabel: 'Deleting…',
          },
        }}
      />
      <RowsDialogs
        scope={scope}
        table={table}
        // An open editor holds a row the refused refresh no longer shows.
        editing={readAccessLost(rows) ? undefined : editing}
        importing={importing}
        onEditingClose={() => {
          setEditing(undefined);
        }}
        onImportClose={() => {
          setImporting(false);
        }}
      />
    </div>
  );
}

/** What a person knows the row by: its key, or else its first column. */
function rowName(table: DataTableDefinition, row: DataTableRow | undefined) {
  const column = table.keyColumn ?? table.columns[0]?.name;
  const text =
    column === undefined ? undefined : tableCellText(row?.values[column]);
  return text === undefined || text === '' ? 'It' : `“${text}”`;
}

function RowsDialogs({
  scope,
  table,
  editing,
  importing,
  onEditingClose,
  onImportClose,
}: Readonly<{
  scope: TableScope;
  table: DataTableDefinition;
  editing: RowEdit | undefined;
  importing: boolean;
  onEditingClose: () => void;
  onImportClose: () => void;
}>) {
  return (
    <>
      {editing === undefined ? null : (
        <TableRowEditor
          scope={scope}
          table={editing.table}
          schemaChanged={
            JSON.stringify(editing.table.columns) !==
            JSON.stringify(table.columns)
          }
          row={editing.row}
          onClose={onEditingClose}
        />
      )}{' '}
      {importing ? (
        <ImportTableCsv scope={scope} table={table} onClose={onImportClose} />
      ) : null}
    </>
  );
}
