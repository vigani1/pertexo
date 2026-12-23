import { COLUMN_TYPES } from '../../model/column-types';
import { useId, useState } from 'react';
import type {
  DataTableDefinition,
  DataTableSchemaEdit,
} from '@pertexo/contracts';
import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { SheetClose } from '@/components/ui/sheet';
import { ActionDialog } from '@/components/patterns/actions/dialog';
import { useTableCommand } from '../../data/tables.mutations';
import type { TableScope } from '../../data/tables.api';
import { TableCommandFeedback } from '../command-feedback';

import {
  readColumnEdit,
  type ColumnEditIntent,
  type ColumnEditFields,
} from '../../model/columns';
import { ColumnFields } from './fields';

export function EditTableColumns({
  scope,
  table,
  onClose,
}: Readonly<{
  scope: TableScope;
  table: DataTableDefinition;
  onClose: () => void;
}>) {
  const formId = useId();
  const [base] = useState(table);
  const [intent, setIntent] = useState<ColumnEditIntent>();
  const [fields, setFields] = useState<ColumnEditFields>(() => ({
    name: '',
    type: 'text',
    required: false,
    defaultText: '',
    keyId:
      base.columns.find((column) => column.name === base.keyColumn)?.id ?? '',
  }));
  const [error, setError] = useState<string>();
  const command = useTableCommand(
    scope,
    (body: DataTableSchemaEdit) => ({ kind: 'schema', tableId: base.id, body }),
    { action: 'changing table columns', onDone: onClose },
  );
  const locked = command.pending || command.uncertain;
  function choose(next: ColumnEditIntent) {
    if (locked) return;
    setIntent(next);
    setFields((current) => ({
      ...current,
      name:
        next.kind === 'rename'
          ? (base.columns.find((column) => column.id === next.id)?.name ?? '')
          : '',
    }));
    setError(undefined);
    command.reset();
  }
  function submit() {
    if (locked || intent === undefined) return;
    try {
      void command.send(readColumnEdit(base.revision, intent, fields));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Check the column values.',
      );
    }
  }
  return (
    <ActionDialog
      title="Edit columns"
      description={`${base.name} · Workflows keep working when you rename a column. Deleting one removes its values, and steps that use it need a look.`}
      locked={locked}
      onClose={onClose}
      footer={
        <>
          <SheetClose
            render={<Button type="button" variant="ghost" disabled={locked} />}
          >
            {intent === undefined ? 'Close' : 'Cancel'}
          </SheetClose>
          {intent === undefined ? null : (
            <Button
              type="submit"
              form={formId}
              variant={intent.kind === 'remove' ? 'destructive' : 'primary'}
              disabled={locked}
            >
              {command.pending ? 'Saving…' : SUBMIT_LABELS[intent.kind]}
            </Button>
          )}
        </>
      }
    >
      <ColumnChoices
        base={base}
        chosen={intent?.kind}
        locked={locked}
        onChoose={choose}
      />
      {intent === undefined ? null : (
        <form
          id={formId}
          className="grid gap-4 border-t border-border pt-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {/* Says what Save will do, whichever row or button was chosen. */}
          <h3 className="text-lead font-semibold wrap-anywhere">
            {editTitle(base, intent)}
          </h3>
          <ColumnFields
            table={base}
            intent={intent}
            fields={fields}
            locked={locked}
            onChange={(patch) => {
              setFields((current) => ({ ...current, ...patch }));
            }}
          />
          {error === undefined ? null : <Notice tone="warning">{error}</Notice>}
          <TableCommandFeedback command={command} />
        </form>
      )}
    </ActionDialog>
  );
}

const SUBMIT_LABELS: Readonly<Record<ColumnEditIntent['kind'], string>> = {
  add: 'Add column',
  rename: 'Rename column',
  key: 'Change unique key',
  remove: 'Delete column',
};

function editTitle(
  { columns }: DataTableDefinition,
  intent: ColumnEditIntent,
): string {
  if (intent.kind === 'add') return 'New column';
  if (intent.kind === 'key') return 'Change the unique key';
  const name = columns.find((column) => column.id === intent.id)?.name ?? '';
  return intent.kind === 'rename' ? `Rename “${name}”` : `Delete “${name}”`;
}

function ColumnChoices({
  base,
  chosen,
  locked,
  onChoose,
}: Readonly<{
  base: DataTableDefinition;
  chosen: ColumnEditIntent['kind'] | undefined;
  locked: boolean;
  onChoose: (intent: ColumnEditIntent) => void;
}>) {
  return (
    <>
      <ul className="divide-y divide-border">
        {base.columns.map((column) => (
          <li
            key={column.id}
            className="flex items-center justify-between gap-3 py-2"
          >
            <span className="min-w-0 text-sm">
              <span className="block font-medium wrap-anywhere">
                {column.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {COLUMN_TYPES[column.type].label}
                {column.required ? ' · required' : ''}
                {base.keyColumn === column.name ? ' · unique key' : ''}
              </span>
            </span>
            <div className="flex shrink-0 gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Rename ${column.name}`}
                title="Rename"
                disabled={locked}
                onClick={() => {
                  onChoose({ kind: 'rename', id: column.id });
                }}
              >
                <PencilIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Delete ${column.name}`}
                title="Delete"
                disabled={locked || base.columns.length === 1}
                onClick={() => {
                  onChoose({ kind: 'remove', id: column.id });
                }}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          aria-expanded={chosen === 'add'}
          disabled={locked}
          onClick={() => {
            onChoose({ kind: 'add' });
          }}
        >
          <PlusIcon aria-hidden="true" data-icon="inline-start" />
          New column
        </Button>
        <Button
          type="button"
          variant="outline"
          aria-expanded={chosen === 'key'}
          disabled={locked}
          onClick={() => {
            onChoose({ kind: 'key' });
          }}
        >
          Unique key
        </Button>
      </div>
    </>
  );
}
