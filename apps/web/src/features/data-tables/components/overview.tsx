import { RuleHeading } from '@/components/patterns/lists/rule-heading';
import { UnavailableDataTable } from './unavailable';
import { Link } from '@tanstack/react-router';
import type { DataTablesResponse } from '@pertexo/contracts';
import { EllipsisIcon, PlusIcon, Table2Icon } from 'lucide-react';
import { PageHeaderActions } from '@/components/patterns/page-header';
import {
  Empty,
  EmptyActions,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '@/components/patterns/states/empty';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatByteLength } from '@/lib/format/bytes';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { Row, RowList } from '@/components/patterns/lists/row';
import { pluralWord } from '@/lib/format/count';
import { isEmptyTableCollection } from '../model/collection';
/** The workspace's own actions: a new table, and its limits for admins. */
export function WorkspaceTableActions({
  editable,
  admin,
  onDialog,
}: Readonly<{
  editable: boolean;
  admin: boolean;
  onDialog: (dialog: 'create' | 'limits') => void;
}>) {
  return (
    <PageHeaderActions>
      {admin ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onDialog('limits');
          }}
        >
          Table limits
        </Button>
      ) : null}
      {editable ? (
        <Button
          type="button"
          variant="primary"
          onClick={() => {
            onDialog('create');
          }}
        >
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          New table
        </Button>
      ) : null}
    </PageHeaderActions>
  );
}

/** One table's actions: its columns, and delete in the menu. */
export function TableActions({
  onDialog,
}: Readonly<{ onDialog: (dialog: 'remove' | 'columns') => void }>) {
  return (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          onDialog('columns');
        }}
      >
        Edit columns
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="More table actions"
            />
          }
        >
          <EllipsisIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            variant="destructive"
            onClick={() => {
              onDialog('remove');
            }}
          >
            Delete table
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/**
 * Every table as a row: its name and key, how many rows it holds. The
 * chosen one lifts; the storage they share sits under the list.
 */
export function TableList({
  tables,
  unavailableTables,
  quotas,
  selectedId,
  workspaceId,
  onCreate,
}: Readonly<{
  tables: DataTablesResponse['tables'];
  unavailableTables?: DataTablesResponse['unavailableTables'];
  quotas: DataTablesResponse['quotas'] | undefined;
  selectedId: string | undefined;
  workspaceId: string;
  onCreate?: (() => void) | undefined;
}>) {
  if (isEmptyTableCollection({ tables, unavailableTables }))
    return (
      <Empty>
        <EmptyMedia>
          <Table2Icon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No tables yet</EmptyTitle>
        <EmptyDescription>
          {onCreate === undefined
            ? 'Tables your team creates appear here. Workflows can use them to look up records or save values between runs.'
            : 'Create a table to keep orders, reference values or workflow state.'}
        </EmptyDescription>
        {onCreate === undefined ? null : (
          <EmptyActions>
            <Button type="button" variant="primary" onClick={onCreate}>
              <PlusIcon aria-hidden="true" data-icon="inline-start" />
              New table
            </Button>
          </EmptyActions>
        )}
      </Empty>
    );
  return (
    <nav aria-label="Tables" className="flex min-w-0 flex-col">
      <RuleHeading
        appearance="quota"
        {...(quotas === undefined
          ? {}
          : {
              count: `${String(quotas.tableCount)} of ${String(quotas.tableLimit)}`,
            })}
      >
        Tables
      </RuleHeading>
      {/* The chosen damaged table says so in the detail, not twice. */}
      {unavailableTables
        ?.filter((item) => item.id !== selectedId)
        .map((item) => (
          <div key={item.id} className="mt-2">
            <UnavailableDataTable name={item.name} />
          </div>
        ))}
      <RowList className="mt-2">
        {tables.map((item) => {
          const selected = item.id === selectedId;
          return (
            <Row key={item.id} selected={selected} className="p-0">
              <Link
                to="/w/$workspaceId/data-tables/$tableId"
                params={{ workspaceId, tableId: item.id }}
                aria-current={selected ? 'page' : undefined}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-lg px-3.5 py-3 outline-none focus-ring"
              >
                <span className="min-w-0">
                  <span className="block truncate text-lead font-semibold">
                    {item.name}
                  </span>
                  <span className="block truncate text-meta text-subtle-foreground">
                    {item.keyColumn === null
                      ? 'no unique key'
                      : `key ${item.keyColumn}`}
                  </span>
                </span>
                <span className="font-mono text-caption text-subtle-foreground tabular-nums">
                  {item.rowCount.toLocaleString(FORMAT_LOCALE)}
                  <span className="sr-only">
                    {' '}
                    {pluralWord(item.rowCount, 'row')}
                  </span>
                </span>
              </Link>
            </Row>
          );
        })}
      </RowList>
      {quotas === undefined ? null : (
        <p className="mt-3.5 font-mono text-caption text-subtle-foreground">
          storage {formatByteLength(quotas.storedBytes)} of{' '}
          {formatByteLength(quotas.byteLimit)}
        </p>
      )}
    </nav>
  );
}
