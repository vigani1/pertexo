import type { DataTableDefinition } from '@pertexo/contracts';
import type {
  DataTableColumn,
  DataTableRow,
  DataTableResult,
} from '@pertexo/node-sdk';
import {
  CheckIcon,
  KeyRoundIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/class-names';
import { tableCellText } from '../../model/values';
import { COLUMN_TYPES } from '../../model/column-types';

const recordsDivider = 'border-b border-border last:border-0';

/**
 * A cell in its type's voice: numbers and dates in mono, true and false as
 * marks, JSON as compact code, an empty cell as a faint dash.
 */
function TableCell({
  type,
  value,
}: Readonly<{ type: DataTableColumn['type']; value: unknown }>) {
  const text = tableCellText(value);
  if (text === undefined)
    return (
      <span className="text-subtle-foreground">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Empty</span>
      </span>
    );
  if (type === 'boolean')
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 text-xs font-medium',
          value === true ? 'text-success' : 'text-muted-foreground',
        )}
      >
        {value === true ? (
          <CheckIcon aria-hidden="true" className="size-3.5" />
        ) : (
          <XIcon aria-hidden="true" className="size-3.5" />
        )}
        {text}
      </span>
    );
  if (type === 'number' || type === 'date')
    return <span className="font-mono tabular-nums">{text}</span>;
  if (type === 'json')
    return (
      <code className="line-clamp-2 font-mono text-xs break-all text-foreground/80">
        {text}
      </code>
    );
  return (
    // As wide as its words up to a limit, so a short name stays on one line.
    <div className="line-clamp-4 w-max max-w-64 break-words whitespace-pre-wrap @max-2xl/records:w-auto @max-2xl/records:max-w-none">
      {text}
    </div>
  );
}

export function RowsGrid({
  table,
  page,
  pending,
  updating = false,
  filtered,
  editable,
  locked,
  onEdit,
  onDelete,
}: Readonly<{
  table: DataTableDefinition;
  page: DataTableResult | undefined;
  pending: boolean;
  updating?: boolean;
  filtered: boolean;
  editable: boolean;
  locked: boolean;
  onEdit: (row: DataTableRow) => void;
  onDelete: (row: DataTableRow) => void;
}>) {
  return (
    <div className="@container/records relative max-w-full overflow-x-auto">
      <table
        aria-busy={pending || updating}
        className="w-full text-left text-sm @max-2xl/records:block"
      >
        <caption className="sr-only">{table.name} rows</caption>
        <thead className="bg-select @max-2xl/records:sr-only">
          <tr className="border-b border-border">
            {table.columns.map((column) => {
              const look = COLUMN_TYPES[column.type];
              const Icon =
                column.name === table.keyColumn ? KeyRoundIcon : look.icon;
              return (
                <th
                  key={column.name}
                  scope="col"
                  className={cn(
                    'px-4 py-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground',
                    column.type === 'number' && 'text-right',
                  )}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon
                      aria-hidden="true"
                      className={cn('size-3.5', look.text)}
                    />
                    <span className="font-mono text-foreground/90">
                      {column.name}
                    </span>
                    <span className="sr-only">, {look.label}</span>
                  </span>
                </th>
              );
            })}
            {editable ? (
              <th scope="col" className="w-20 px-2 py-2.5">
                <span className="sr-only">Actions</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody className="@max-2xl/records:block">
          {pending
            ? Array.from({ length: 3 }, (_, index) => (
                <tr
                  key={`loading-${String(index)}`}
                  aria-hidden="true"
                  className={recordsDivider}
                >
                  <td
                    colSpan={table.columns.length + (editable ? 1 : 0)}
                    className="px-4 py-3"
                  >
                    <Skeleton className="h-3.5 w-full max-w-md" />
                  </td>
                </tr>
              ))
            : null}
          {page?.rows.map((row) => (
            <DataRow
              key={row.id}
              table={table}
              row={row}
              editable={editable}
              locked={locked}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
      {page?.rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
          {updating
            ? 'Waiting for the new results.'
            : emptyRowsText(table, filtered, editable)}
        </p>
      ) : null}
    </div>
  );
}

function DataRow({
  table,
  row,
  editable,
  locked,
  onEdit,
  onDelete,
}: Readonly<{
  table: DataTableDefinition;
  row: DataTableRow;
  editable: boolean;
  locked: boolean;
  onEdit: (row: DataTableRow) => void;
  onDelete: (row: DataTableRow) => void;
}>) {
  return (
    <tr
      className={cn(
        recordsDivider,
        'group/row @max-2xl/records:grid transition-colors hover:bg-select-raised focus-within:bg-select-raised motion-reduce:transition-none',
      )}
    >
      {table.columns.map((column) => (
        <td
          key={column.name}
          className={cn(
            'px-4 py-2.5 align-top @max-2xl/records:grid @max-2xl/records:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @max-2xl/records:gap-3 @max-2xl/records:py-1.5 @max-2xl/records:break-words',
            column.type === 'number' && 'text-right',
            // A number or a day never breaks across lines.
            (column.type === 'number' || column.type === 'date') &&
              'whitespace-nowrap',
          )}
        >
          <span
            aria-hidden="true"
            className="hidden text-left font-mono text-xs whitespace-normal text-muted-foreground @max-2xl/records:block"
          >
            {column.name}
          </span>
          <TableCell type={column.type} value={row.values[column.name]} />
        </td>
      ))}
      {editable ? (
        <td className="px-2 py-1.5 align-top">
          {/* Shown on hover or focus; always on touch screens. */}
          <div className="flex justify-end gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 motion-reduce:transition-none">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Edit"
              title="Edit row"
              disabled={locked}
              onClick={() => {
                onEdit(row);
              }}
            >
              <PencilIcon aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="remove-icon"
              size="icon-sm"
              aria-label="Delete"
              title="Delete row"
              disabled={locked}
              onClick={() => {
                onDelete(row);
              }}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          </div>
        </td>
      ) : null}
    </tr>
  );
}

function emptyRowsText(
  table: DataTableDefinition,
  filtered: boolean,
  editable: boolean,
): string {
  if (filtered) return 'No rows match this filter. Try a different filter.';
  if (table.rowCount > 0)
    return 'No rows on this page. Go to the previous page or refresh rows.';
  if (editable) return 'No rows yet. Add a row or import CSV to start.';
  return 'No rows yet. Rows added by your team or workflows will appear here.';
}
