import { utf8ByteLength } from '@pertexo/workflow-model';
import {
  ARTIFACT_INPUT_MAX_BYTES,
  escapeCsvValue,
  formatByteSize,
} from '@pertexo/node-sdk';
import type { JsonValue } from '@pertexo/node-sdk/server';
import type { CoreCreateFileConfig } from './create-file.schemas.js';
import { inspectInlineFile } from './file-input.js';
import { refuseFileCreation } from './create-file.errors.js';
import { writeWorkbook, XLSX_MEDIA_TYPE } from './xlsx/workbook.js';

export async function encodeFile(
  config: CoreCreateFileConfig,
  data: JsonValue,
  signal: AbortSignal,
): Promise<Readonly<{ bytes: Uint8Array; mediaType: string }>> {
  const file = inspectInlineFile(config, data);
  if (file.kind === 'invalid') refuseFileCreation(file.code, file.message);
  if (file.kind === 'xlsx') {
    return {
      bytes: await collectWorkbook(
        writeWorkbook(
          {
            sheetName: file.sheetName,
            columns: file.columns,
            rows: file.rows,
          },
          signal,
        ),
      ),
      mediaType: XLSX_MEDIA_TYPE,
    };
  }
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  const append = (text: string): void => {
    signal.throwIfAborted();
    byteLength += utf8ByteLength(text);
    if (byteLength > ARTIFACT_INPUT_MAX_BYTES)
      refuseFileCreation(
        'size',
        `The created file exceeds ${formatByteSize(ARTIFACT_INPUT_MAX_BYTES)}, including its header and quoting. Choose fewer columns or split the data into smaller files.`,
      );
    chunks.push(Buffer.from(text, 'utf8'));
  };
  try {
    if (file.kind === 'json') append(JSON.stringify(file.data));
    else if (file.kind === 'text') append(file.text);
    else {
      append(file.columns.map(escapeCsvValue).join(file.delimiter) + '\r\n');
      for (const row of file.rows)
        append(
          file.columns
            .map((name) =>
              escapeCsvValue(
                Object.hasOwn(row, name) ? (row[name] ?? null) : null,
              ),
            )
            .join(file.delimiter) + '\r\n',
        );
    }
    return {
      bytes: Buffer.concat(chunks, byteLength),
      mediaType: FILE_MEDIA_TYPES[file.kind],
    };
  } finally {
    for (const chunk of chunks) chunk.fill(0);
  }
}

async function collectWorkbook(
  parts: AsyncIterable<Uint8Array>,
): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  try {
    for await (const chunk of parts) {
      byteLength += chunk.byteLength;
      if (byteLength > ARTIFACT_INPUT_MAX_BYTES)
        refuseFileCreation(
          'size',
          `The created workbook exceeds ${formatByteSize(ARTIFACT_INPUT_MAX_BYTES)}. Choose From pages, fewer columns or split the data into smaller files.`,
        );
      chunks.push(Buffer.from(chunk));
    }
    return Buffer.concat(chunks, byteLength);
  } finally {
    for (const chunk of chunks) chunk.fill(0);
  }
}

const FILE_MEDIA_TYPES = {
  json: 'application/json',
  csv: 'text/csv; charset=utf-8',
  text: 'text/plain; charset=utf-8',
} as const;
