import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_SORT_CONFIG_SCHEMA,
  CORE_SORT_INPUT_SCHEMA,
  CORE_SORT_OUTPUT_SCHEMA,
} from './sort.schemas.js';
export const CORE_SORT_DEFINITION = Object.freeze({
  key: 'core.sort',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Sort is stable. Numeric keys compare numerically and text keys by UTF-16 code-unit order; present non-null keys must match the declared type.',
  'Missing and null keys keep their original relative order in the chosen first/last bucket, independent of ascending/descending direction.',
] as const);
const CORE_SORT_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_SORT_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Sort items',
    description: 'Order items by a number or text field',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_SORT_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_SORT_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_SORT_OUTPUT_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  ports: Object.freeze({
    inputs: Object.freeze(['in']),
    outputs: Object.freeze(['out']),
  }),
  credentialRequirements: Object.freeze([]),
  connectionRequirements: Object.freeze([]),
  retryClass: 'safe',
  resourceClass: 'cpu',
  capabilities: Object.freeze([]),
  executor: CORE_SORT_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_SORT_REGISTRATION = Object.freeze({
  manifest: CORE_SORT_MANIFEST,
  assistantDisclosure: {
    config: {
      visible: ['path', 'valueType', 'direction', 'missing'],
      masked: [],
    },
    inputs: { visible: ['items'], masked: [] },
  } as const,
  configSchema: CORE_SORT_CONFIG_SCHEMA,
  inputSchema: CORE_SORT_INPUT_SCHEMA,
  outputSchema: CORE_SORT_OUTPUT_SCHEMA,
});
