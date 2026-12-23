import type { DataTableDefinition } from '@pertexo/contracts';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { FieldLabel as Label } from '@/components/ui/field';
import { ChoiceSelect } from '@/components/patterns/choice-select';
import type { ColumnEditIntent, ColumnEditFields } from '../../model/columns';
import { isDataTableKeyColumn } from '@pertexo/node-sdk';
import { FORMAT_LOCALE } from '@/lib/format/locale';

import { COLUMN_TYPE_CHOICES } from '../../model/column-types';
/** How to write the starting value, for the type being added. */
const DEFAULT_HINTS: Readonly<Record<ColumnEditFields['type'], string>> = {
  text: 'Any text.',
  number: 'A number, such as 42.',
  boolean: 'true or false.',
  date: 'A date, such as 2026-12-31.',
  json: 'JSON, such as {"open": true}.',
};

export function ColumnFields({
  table,
  intent,
  fields,
  locked,
  onChange,
}: Readonly<{
  table: DataTableDefinition;
  intent: ColumnEditIntent;
  fields: ColumnEditFields;
  locked: boolean;
  onChange: (patch: Partial<ColumnEditFields>) => void;
}>) {
  const selected =
    intent.kind === 'remove'
      ? table.columns.find((column) => column.id === intent.id)
      : undefined;
  return (
    <fieldset disabled={locked} className="grid gap-3">
      {intent.kind === 'add' || intent.kind === 'rename' ? (
        <>
          <Label htmlFor="edit-column-name">Column name</Label>
          <Input
            id="edit-column-name"
            value={fields.name}
            maxLength={64}
            required
            onChange={(event) => {
              onChange({ name: event.target.value });
            }}
          />
        </>
      ) : null}
      {intent.kind === 'add' ? (
        <>
          <Label htmlFor="edit-column-type">Column type</Label>
          <ChoiceSelect
            id="edit-column-type"
            value={fields.type}
            choices={COLUMN_TYPE_CHOICES}
            onChange={(value) => {
              onChange({ type: value as ColumnEditFields['type'] });
            }}
          />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={fields.required}
              onCheckedChange={(required) => {
                onChange({ required });
              }}
            />
            Required column
          </label>
          <Label htmlFor="edit-column-default">
            Default for existing rows
            {fields.required ? ' (required)' : ' (optional)'}
          </Label>
          <Input
            id="edit-column-default"
            value={fields.defaultText}
            onChange={(event) => {
              onChange({ defaultText: event.target.value });
            }}
          />
          <p className="text-xs text-muted-foreground">
            {DEFAULT_HINTS[fields.type]}
            {fields.required ? null : ' Leave it empty for empty cells.'}
          </p>
        </>
      ) : null}
      {intent.kind === 'key' ? (
        <>
          <Label htmlFor="edit-table-key">Unique key</Label>
          <ChoiceSelect
            id="edit-table-key"
            value={fields.keyId}
            choices={[
              { value: '', label: 'No unique key' },
              ...table.columns.filter(isDataTableKeyColumn).map((column) => ({
                value: column.id,
                label: column.name,
              })),
            ]}
            onChange={(keyId) => {
              onChange({ keyId });
            }}
          />
          <p className="text-xs text-muted-foreground">
            Every existing value must be unique and fit the key limit. A
            rejected change leaves the table as it was.
          </p>
        </>
      ) : null}
      {intent.kind === 'remove' ? (
        <Notice tone="warning">
          Delete {selected?.name} and its cells in all{' '}
          {table.rowCount.toLocaleString(FORMAT_LOCALE)} rows?
          {table.keyColumn === selected?.name
            ? ' This also clears the unique key.'
            : ''}{' '}
          Steps that use this column will need another one.
        </Notice>
      ) : null}
    </fieldset>
  );
}
