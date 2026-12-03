import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_BATCH_CONFIG_SCHEMA,
  CORE_BATCH_INPUT_SCHEMA,
  CORE_BATCH_OUTPUT_SCHEMA,
} from './batch.schemas.js';
export const CORE_BATCH_DEFINITION = Object.freeze({
  key: 'core.batch',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Return ordered arrays of at most size items; the last batch may be smaller. No iteration or execution is started.',
] as const);
const CORE_BATCH_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_BATCH_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Batch items',
    description: 'Split a list into ordered batches',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_BATCH_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_BATCH_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_BATCH_OUTPUT_SCHEMA, {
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
  executor: CORE_BATCH_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_BATCH_REGISTRATION = Object.freeze({
  manifest: CORE_BATCH_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['size'], masked: [] },
    inputs: { visible: ['items'], masked: [] },
  } as const,
  configSchema: CORE_BATCH_CONFIG_SCHEMA,
  inputSchema: CORE_BATCH_INPUT_SCHEMA,
  outputSchema: CORE_BATCH_OUTPUT_SCHEMA,
});
