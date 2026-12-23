import { PlusIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FieldControl,
  FieldDescription,
  FieldError,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/class-names';
import type { FieldValidation } from '@/components/ui/use-field-validation';
import {
  credentialErrors,
  MAX_HEADER_ROWS,
  type CredentialDraft,
  type CredentialField,
  type HeaderRow,
} from '../../model/credential-draft';
import { SECRET_DESCRIPTION } from './secret-description';

const HEADER_COLUMNS =
  'grid gap-2 grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]';
const REMOVABLE_HEADER_COLUMNS =
  'grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]';

type HttpDraft = Extract<CredentialDraft, { provider: 'http' }>;

/**
 * Header name/value pairs sent with every call. Values are masked while typed
 * and never shown again once saved.
 */
export function HttpHeaderEditor({
  draft,
  idPrefix,
  disabled,
  validation,
  onChange,
  createId,
}: Readonly<{
  draft: HttpDraft;
  idPrefix: string;
  disabled: boolean;
  validation: FieldValidation<CredentialField>;
  onChange: (draft: HttpDraft) => void;
  createId: () => string;
}>) {
  function update(rows: readonly HeaderRow[], field?: CredentialField) {
    const next: HttpDraft = { provider: 'http', headers: rows };
    onChange(next);
    if (field !== undefined)
      validation.change(field, credentialErrors(next)[field]);
  }

  const formError = validation.error('headers');

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">Headers</legend>
      {/* Column names once, over the rows; each field names itself too. */}
      <div
        aria-hidden="true"
        className={cn(
          HEADER_COLUMNS,
          draft.headers.length > 1 && REMOVABLE_HEADER_COLUMNS,
          '-mb-1 text-xs text-muted-foreground',
        )}
      >
        <span>Name</span>
        <span>Value</span>
        {draft.headers.length > 1 ? (
          <span className="w-9 pointer-coarse:w-10" />
        ) : null}
      </div>
      <ol className="flex flex-col gap-3">
        {draft.headers.map((row, index) => (
          <HttpHeaderRow
            key={row.id}
            row={row}
            index={index}
            idPrefix={idPrefix}
            disabled={disabled}
            validation={validation}
            removable={draft.headers.length > 1}
            onChange={(next, field) => {
              update(
                draft.headers.map((candidate) =>
                  candidate.id === row.id ? next : candidate,
                ),
                field,
              );
            }}
            onRemove={() => {
              update(
                draft.headers.filter((candidate) => candidate.id !== row.id),
              );
            }}
          />
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          // Its icon lines up with the fields above, not its own padding.
          className="-ml-2.5"
          disabled={disabled || draft.headers.length >= MAX_HEADER_ROWS}
          onClick={() => {
            update([...draft.headers, { id: createId(), name: '', value: '' }]);
          }}
        >
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Add header
        </Button>
      </div>
      {formError === undefined ? null : <FieldError>{formError}</FieldError>}
    </fieldset>
  );
}

function HttpHeaderRow({
  row,
  index,
  idPrefix,
  disabled,
  validation,
  removable,
  onChange,
  onRemove,
}: Readonly<{
  row: HeaderRow;
  index: number;
  idPrefix: string;
  disabled: boolean;
  validation: FieldValidation<CredentialField>;
  removable: boolean;
  onChange: (row: HeaderRow, field: CredentialField) => void;
  onRemove: () => void;
}>) {
  const nameField: CredentialField = `header-name:${row.id}`;
  const valueField: CredentialField = `header-value:${row.id}`;
  const nameError = validation.error(nameField);
  const valueError = validation.error(valueField);
  const nameId = `${idPrefix}-header-${row.id}-name`;
  const valueId = `${idPrefix}-header-${row.id}-value`;
  return (
    <li
      className={cn(
        HEADER_COLUMNS,
        removable && REMOVABLE_HEADER_COLUMNS,
        'items-start',
      )}
    >
      <FieldControl>
        <Input
          ref={validation.register(nameField)}
          id={nameId}
          aria-label={`Header ${String(index + 1)} name`}
          placeholder="Authorization"
          autoComplete="off"
          spellCheck={false}
          maxLength={128}
          disabled={disabled}
          value={row.name}
          aria-invalid={nameError !== undefined}
          aria-describedby={
            nameError === undefined ? undefined : `${nameId}-error`
          }
          onChange={(event) => {
            const name = event.currentTarget.value;
            onChange({ ...row, name }, nameField);
          }}
        />
      </FieldControl>
      <FieldControl>
        <Input
          ref={validation.register(valueField)}
          id={valueId}
          type="password"
          aria-label={`Header ${String(index + 1)} value`}
          placeholder="Bearer …"
          autoComplete="new-password"
          spellCheck={false}
          maxLength={8_192}
          disabled={disabled}
          value={row.value}
          aria-invalid={valueError !== undefined}
          aria-describedby={
            valueError === undefined
              ? `${valueId}-description`
              : `${valueId}-description ${valueId}-error`
          }
          onChange={(event) => {
            const value = event.currentTarget.value;
            onChange({ ...row, value }, valueField);
          }}
        />
      </FieldControl>
      {/* A lone row can't go, so it has no Remove to press. */}
      {removable ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove header ${String(index + 1)}`}
          disabled={disabled}
          onClick={onRemove}
        >
          <XIcon aria-hidden="true" />
        </Button>
      ) : null}
      <FieldDescription id={`${valueId}-description`} className="col-start-2">
        {SECRET_DESCRIPTION}
      </FieldDescription>
      {nameError === undefined ? null : (
        <FieldError id={`${nameId}-error`} className="col-span-full">
          {nameError}
        </FieldError>
      )}
      {valueError === undefined ? null : (
        <FieldError id={`${valueId}-error`} className="col-span-full">
          {valueError}
        </FieldError>
      )}
    </li>
  );
}
