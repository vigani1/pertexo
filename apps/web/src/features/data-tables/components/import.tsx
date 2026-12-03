import { DATA_TABLE_LIMITS, formatByteSize } from '@pertexo/node-sdk';
import { formatCount } from '@/lib/format/count';
import { useId, useState } from 'react';
import type { DataTableDefinition } from '@pertexo/contracts';
import { Button } from '@/components/ui/button';
import { FileDrop } from '@/components/ui/file-drop';
import { Textarea } from '@/components/ui/textarea';
import { FieldLabel as Label } from '@/components/ui/field';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { SheetClose } from '@/components/ui/sheet';
import { ActionDialog } from '@/components/patterns/actions/dialog';
import { useTableCommand } from '../data/tables.mutations';
import type { TableScope } from '../data/tables.api';
import { TableCommandFeedback } from './command-feedback';

const IMPORT_SIZE = formatByteSize(DATA_TABLE_LIMITS.csvImportBytes);
export function ImportTableCsv({
  scope,
  table,
  onClose,
}: Readonly<{
  scope: TableScope;
  table: DataTableDefinition;
  onClose: () => void;
}>) {
  const formId = useId();
  const [csv, setCsv] = useState('');
  const [error, setError] = useState<string>();
  const [reading, setReading] = useState(false);
  const command = useTableCommand(
    scope,
    (body: { csv: string }) => ({ kind: 'import', tableId: table.id, body }),
    { action: 'importing these rows', onDone: onClose },
  );
  const locked = command.pending || command.uncertain || reading;
  return (
    <ActionDialog
      surface="drawer"
      title="Import CSV"
      description={`Up to ${IMPORT_SIZE} and ${formatCount(DATA_TABLE_LIMITS.batchRows, 'row')}. Split larger files. Every row must match ${table.name}. The whole import is saved together.`}
      locked={locked}
      onClose={onClose}
      footer={
        <>
          <SheetClose
            render={<Button type="button" variant="ghost" disabled={locked} />}
          >
            Cancel
          </SheetClose>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={locked || csv === ''}
          >
            {command.pending ? 'Importing…' : 'Import rows'}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (
            new TextEncoder().encode(JSON.stringify({ csv })).length > 1_048_000
          ) {
            setError(
              `The request is larger than ${IMPORT_SIZE}. Split the CSV file.`,
            );
            return;
          }
          void command.send({ csv });
        }}
      >
        <Label htmlFor="csv-file">Choose a UTF-8 CSV file</Label>
        <FileDrop
          id="csv-file"
          aria-label="Choose a UTF-8 CSV file"
          accept=".csv,text/csv"
          disabled={locked}
          onChoose={(file) => {
            if (file.size > DATA_TABLE_LIMITS.csvImportBytes) {
              setError(
                `This file exceeds ${IMPORT_SIZE}. Split it before importing.`,
              );
              return;
            }
            setReading(true);
            void file
              .text()
              .then((text) => {
                setCsv(text);
                setError(undefined);
              })
              .catch(() => {
                setError('The file could not be read.');
              })
              .finally(() => {
                setReading(false);
              });
          }}
        />
        <div className="grid gap-2">
          <Label htmlFor="csv-text">Or paste CSV</Label>
          <Textarea
            id="csv-text"
            typography="compact-code"
            rows={8}
            disabled={locked}
            value={csv}
            onChange={(event) => {
              setCsv(event.target.value);
            }}
            placeholder={table.columns.map((column) => column.name).join(',')}
            required
          />
        </div>
        <p className="break-words text-xs text-muted-foreground">
          Header: {table.columns.map((column) => column.name).join(', ')}.
          Numbers and true/false use the column type. JSON cells need valid
          JSON.
        </p>
        {error === undefined ? null : <Notice tone="warning">{error}</Notice>}
        <TableCommandFeedback command={command} />
      </form>
    </ActionDialog>
  );
}
