import type { JsonValue } from '@pertexo/node-sdk';
import { COLLECTION_MAX_ITEMS } from '../lists/collection.schemas.js';
import {
  FILE_COLUMN_NAME_CHARACTERS,
  fileColumnNameSchema,
  type CoreCreateFileConfig,
  type CoreCreateFileInput,
} from './create-file.schemas.js';

type Row = Readonly<Record<string, JsonValue>>;
export type RowFormat = 'CSV' | 'Excel';

function invalid(
  code: 'data' | 'size' | 'columns',
  message: string,
  field: 'data' | 'pages' = 'data',
) {
  return { kind: 'invalid' as const, code, message, field };
}

export function selectFileSource(
  config: CoreCreateFileConfig,
  input: CoreCreateFileInput,
) {
  if (!('inputMode' in config) || config.inputMode !== 'pages')
    return 'data' in input
      ? { kind: 'data' as const, data: input.data }
      : invalid(
          'data',
          'Map a value to Data, or choose From pages and map page references.',
        );
  if (!('pages' in input))
    return invalid(
      'data',
      'Map the ordered page references to Pages and choose JSON, CSV or Excel.',
      'pages',
    );
  if (config.format !== 'json' && config.columns.length === 0)
    return invalid(
      'columns',
      `Choose ${config.format === 'csv' ? 'CSV' : 'Excel'} columns explicitly, in output order, when creating a file from pages.`,
      'pages',
    );
  return { kind: 'pages' as const, config, pages: input.pages };
}

export function inspectInlineFile(
  config: CoreCreateFileConfig,
  data: JsonValue,
) {
  if (config.format === 'json') return { kind: 'json' as const, data };
  if (config.format === 'text')
    return typeof data === 'string'
      ? { kind: 'text' as const, text: data }
      : invalid(
          'data',
          'Text files need text. Map a string to Data, or choose JSON.',
        );

  const format = config.format === 'csv' ? 'CSV' : 'Excel';
  if (!Array.isArray(data))
    return invalid(
      'data',
      `${format} needs a list of objects. Map the list to Data.`,
    );
  if (data.length > COLLECTION_MAX_ITEMS)
    return invalid(
      'size',
      `${format} supports up to ${String(COLLECTION_MAX_ITEMS)} rows. Split the data into smaller files.`,
    );
  const rows: Row[] = [];
  for (const [index, row] of (data as readonly JsonValue[]).entries()) {
    if (row === null || typeof row !== 'object' || Array.isArray(row))
      return invalid(
        'data',
        `${format} row ${String(index + 1)} needs an object with named fields.`,
      );
    rows.push(row as Row);
  }
  const columns = tableColumns(rows, config.columns, format);
  if (columns.kind === 'invalid') return columns;
  return config.format === 'csv'
    ? {
        kind: 'csv' as const,
        rows,
        columns: columns.names,
        delimiter: config.delimiter,
      }
    : {
        kind: 'xlsx' as const,
        rows,
        columns: columns.names,
        sheetName: config.sheetName,
      };
}

function tableColumns(
  rows: readonly Row[],
  chosen: readonly string[],
  format: RowFormat,
) {
  if (chosen.length > 0) return { kind: 'columns' as const, names: chosen };
  const columns = new Set<string>();
  for (const row of rows)
    for (const name of Object.keys(row)) {
      if (columns.has(name)) continue;
      if (!fileColumnNameSchema.safeParse(name).success)
        return invalid(
          'columns',
          `${format} field names must be nonblank and at most ${String(FILE_COLUMN_NAME_CHARACTERS)} characters. Choose columns explicitly or rename the fields.`,
        );
      columns.add(name);
      if (columns.size > COLLECTION_MAX_ITEMS)
        return invalid(
          'size',
          `Choose up to ${String(COLLECTION_MAX_ITEMS)} ${format} columns, in output order.`,
        );
    }
  if (columns.size === 0)
    return invalid(
      'columns',
      `Choose ${format} columns when the rows have no fields.`,
    );
  return { kind: 'columns' as const, names: [...columns] };
}
