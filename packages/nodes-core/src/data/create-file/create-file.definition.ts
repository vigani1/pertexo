import {
  ARTIFACT_INPUT_CAPABILITY,
  ARTIFACT_INPUT_MAX_BYTES,
  FILE_PAGE_LIMITS,
  formatByteSize,
  generateSchemaDocument,
  type NodeManifest,
} from '@pertexo/node-sdk';
import { CORE_BOUNDED_JSON_POLICY } from '../../catalog/core-policies.js';
import {
  CORE_CREATE_FILE_CONFIG_SCHEMA,
  CORE_CREATE_FILE_INPUT_SCHEMA,
  CORE_CREATE_FILE_OUTPUT_SCHEMA,
  type CoreCreateFileConfig,
  type CoreCreateFileInput,
} from './create-file.schemas.js';
import { inspectInlineFile, selectFileSource } from './file-input.js';
const CORE_CREATE_FILE_DEFINITION = Object.freeze({
  key: 'core.create_file',
  version: 1,
});
export const CORE_CREATE_FILE_EXECUTOR = Object.freeze({
  ...CORE_CREATE_FILE_DEFINITION,
});
const CORE_CREATE_FILE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_CREATE_FILE_DEFINITION,
  family: 'transform',
  display: Object.freeze({
    name: 'Create file',
    description: 'Turn data into a CSV, Excel, JSON or text file',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_CREATE_FILE_CONFIG_SCHEMA),
  inputSchema: generateSchemaDocument(CORE_CREATE_FILE_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_CREATE_FILE_OUTPUT_SCHEMA, {
    runtimeOnlySemantics: [
      `Inline data creates up to ${formatByteSize(ARTIFACT_INPUT_MAX_BYTES)}. Explicit From pages streams ordered JSON-array files into CSV, Excel or JSON up to ${formatByteSize(FILE_PAGE_LIMITS.fileBytes)}, including headers and quoting. CSV and Excel from pages require explicit columns.`,
      'CSV and Excel take bounded object rows, always write a header, keep explicit column order and protect formula-like text. Excel writes one sheet with a bold frozen header and typed cells. Empty columns discover fields.',
      'Files use existing workspace-scoped artifact storage, accounting and run/preview retention. No external destination is called.',
    ],
  }),
  ports: Object.freeze({
    inputs: Object.freeze(['in']),
    outputs: Object.freeze(['out']),
  }),
  credentialRequirements: Object.freeze([]),
  connectionRequirements: Object.freeze([]),
  retryClass: 'safe',
  resourceClass: 'io',
  capabilities: Object.freeze(['artifact_output', ARTIFACT_INPUT_CAPABILITY]),
  executor: CORE_CREATE_FILE_EXECUTOR,
  executorAbi: 1,
  policyReferences: Object.freeze([CORE_BOUNDED_JSON_POLICY]),
});

export const CORE_CREATE_FILE_REGISTRATION = Object.freeze({
  manifest: CORE_CREATE_FILE_MANIFEST,
  assistantDisclosure: {
    config: {
      visible: ['format', 'inputMode', 'delimiter', 'columns', 'sheetName'],
      masked: [],
    },
    inputs: { visible: ['data', 'pages'], masked: [] },
  } as const,
  configSchema: CORE_CREATE_FILE_CONFIG_SCHEMA,
  inputSchema: CORE_CREATE_FILE_INPUT_SCHEMA,
  inputIssuesForConfig: (config: unknown, input: unknown) => {
    const parsedConfig = config as CoreCreateFileConfig;
    const source = selectFileSource(parsedConfig, input as CoreCreateFileInput);
    const checked =
      source.kind === 'data'
        ? inspectInlineFile(parsedConfig, source.data)
        : source;
    return checked.kind === 'invalid'
      ? [{ path: [checked.field], message: checked.message }]
      : [];
  },
  outputSchema: CORE_CREATE_FILE_OUTPUT_SCHEMA,
});
