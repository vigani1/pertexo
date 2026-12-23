import { useState } from 'react';
import { ChoiceSelect } from '@/components/patterns/choice-select';
import { Field, FieldLabel, LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { InputMappingDraftRow } from '../../../model/inspector/input-mappings/draft';
import type { SchemaValueType } from '../../../model/inspector/input-mappings/schema';

type LiteralRow = Extract<InputMappingDraftRow, { kind: 'literal' }>;

type LiteralEditorProps = Readonly<{
  row: LiteralRow;
  type: SchemaValueType | undefined;
  controlId: string;
  error: string | undefined;
  disabled: boolean;
  onChange: (row: LiteralRow) => void;
}>;

type LiteralMode = 'string' | 'number' | 'boolean' | 'json';

const LITERAL_TYPES = [
  { value: 'string', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'True or false' },
  { value: 'json', label: 'JSON' },
] as const satisfies readonly Readonly<{
  value: LiteralMode;
  label: string;
}>[];

/**
 * A fixed value for one input, edited the way its type reads: text, a
 * number, an on/off switch, or JSON for anything structured. An input whose
 * step declares no type asks for one, so plain text needs no quotes.
 */
export function LiteralEditor(props: LiteralEditorProps) {
  const { row, type, controlId, disabled, onChange } = props;
  const parsed = parseLiteral(row.literalJson);
  const [chosen, setChosen] = useState(() => modeOfValue(parsed));
  if (type !== undefined)
    return <LiteralField {...props} mode={editorMode(type, parsed)} />;
  const mode = editorMode(chosen, parsed);
  return (
    <div
      className={
        mode === 'json'
          ? 'flex flex-col gap-3'
          : 'grid grid-cols-[8rem_minmax(0,1fr)] items-start gap-3'
      }
    >
      <LabelledField id={`${controlId}-type`} label="Type">
        {(control) => (
          <ChoiceSelect
            id={control.id}
            className="w-full"
            value={mode}
            choices={LITERAL_TYPES}
            disabled={disabled}
            onChange={(value) => {
              const next = LITERAL_TYPES.find((item) => item.value === value);
              if (next === undefined) return;
              setChosen(next.value);
              onChange({
                ...row,
                literalJson: convertLiteral(
                  next.value,
                  parsed,
                  row.literalJson,
                ),
              });
            }}
          />
        )}
      </LabelledField>
      <LiteralField {...props} mode={mode} />
    </div>
  );
}

function LiteralField({
  row,
  mode,
  controlId,
  error,
  disabled,
  onChange,
}: LiteralEditorProps & Readonly<{ mode: LiteralMode }>) {
  const parsed = parseLiteral(row.literalJson);
  if (mode === 'boolean')
    return (
      <Field>
        <div className="flex items-center justify-between gap-3">
          <FieldLabel htmlFor={controlId}>Value</FieldLabel>
          <Switch
            id={controlId}
            checked={parsed.value === true}
            disabled={disabled}
            onCheckedChange={(checked) => {
              onChange({ ...row, literalJson: JSON.stringify(checked) });
            }}
          />
        </div>
      </Field>
    );
  if (mode === 'string' || mode === 'number')
    return (
      <LabelledField
        id={controlId}
        label="Value"
        error={
          mode === 'number' && !parsed.ok
            ? 'Enter a number, such as 42.'
            : error
        }
      >
        {(control) => (
          <Input
            {...control}
            name={`inputMapping.${row.id}.value`}
            autoComplete="off"
            typography={mode === 'number' ? 'mono' : 'normal'}
            value={literalText(mode, parsed, row.literalJson)}
            disabled={disabled}
            onChange={(event) => {
              const text = event.currentTarget.value;
              onChange({
                ...row,
                literalJson: mode === 'string' ? JSON.stringify(text) : text,
              });
            }}
          />
        )}
      </LabelledField>
    );
  return (
    <LabelledField id={controlId} label="JSON value" error={error}>
      {(control) => (
        <Textarea
          {...control}
          name={`inputMapping.${row.id}.literal`}
          autoComplete="off"
          spellCheck={false}
          typography="code"
          className="min-h-20"
          value={row.literalJson}
          disabled={disabled}
          onChange={(event) => {
            onChange({ ...row, literalJson: event.currentTarget.value });
          }}
        />
      )}
    </LabelledField>
  );
}

/** The text a typed editor shows for the stored JSON value. */
function literalText(
  mode: 'string' | 'number',
  parsed: ParsedLiteral,
  literalJson: string,
): string {
  if (mode === 'string')
    return typeof parsed.value === 'string' ? parsed.value : '';
  return literalJson === 'null' ? '' : literalJson;
}

type ParsedLiteral = Readonly<{ ok: boolean; value: unknown }>;

function parseLiteral(json: string): ParsedLiteral {
  try {
    return { ok: true, value: JSON.parse(json) as unknown };
  } catch {
    return { ok: false, value: undefined };
  }
}

/** How an untyped value reads; a fresh row's null starts as text. */
function modeOfValue({ ok, value }: ParsedLiteral): LiteralMode {
  if (ok && value === null) return 'string';
  if (typeof value === 'string') return 'string';
  if (typeof value === 'number') return 'number';
  return typeof value === 'boolean' ? 'boolean' : 'json';
}

/** The value carried over to another type, as far as it can be. */
function convertLiteral(
  mode: LiteralMode,
  { value }: ParsedLiteral,
  literalJson: string,
): string {
  switch (mode) {
    case 'json':
      return literalJson;
    case 'boolean':
      return JSON.stringify(value === true || value === 'true');
    case 'number':
      return typeof value === 'string' &&
        value.trim() !== '' &&
        Number.isFinite(Number(value))
        ? String(Number(value))
        : 'null';
    case 'string':
      return value === null || typeof value === 'string'
        ? literalJson
        : JSON.stringify(literalJson);
  }
}

/**
 * Typed editors only when the stored value already fits the type (a fresh
 * row holds null); anything else stays in JSON so no value is reshaped.
 */
function editorMode(
  type: SchemaValueType | LiteralMode,
  parsed: ParsedLiteral,
): LiteralMode {
  const fresh = parsed.ok && parsed.value === null;
  if (type === 'string' && (fresh || typeof parsed.value === 'string'))
    return 'string';
  if (type === 'boolean' && (fresh || typeof parsed.value === 'boolean'))
    return 'boolean';
  const useNumericEditor =
    (type === 'number' || type === 'integer') &&
    (fresh || typeof parsed.value === 'number' || !parsed.ok);
  if (useNumericEditor) return 'number';
  return 'json';
}
