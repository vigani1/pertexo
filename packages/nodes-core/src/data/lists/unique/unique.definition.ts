import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_UNIQUE_CONFIG_SCHEMA,
  CORE_UNIQUE_INPUT_SCHEMA,
  CORE_UNIQUE_OUTPUT_SCHEMA,
} from './unique.schemas.js';
export const CORE_UNIQUE_DEFINITION = Object.freeze({
  key: 'core.unique',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Canonical JSON equality ignores object key order but preserves array order and scalar types. Keep the first item in original order.',
  'Missing keys fail or are explicitly skipped. Null is a real key; duplicate and missing-key counts remain separate. No cross-run state.',
] as const);
const CORE_UNIQUE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_UNIQUE_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Remove duplicates',
    description: 'Keep the first item for each distinct value',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_UNIQUE_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_UNIQUE_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_UNIQUE_OUTPUT_SCHEMA, {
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
  executor: CORE_UNIQUE_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_UNIQUE_REGISTRATION = Object.freeze({
  manifest: CORE_UNIQUE_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['path', 'missing'], masked: [] },
    inputs: { visible: ['items'], masked: [] },
  } as const,
  configSchema: CORE_UNIQUE_CONFIG_SCHEMA,
  inputSchema: CORE_UNIQUE_INPUT_SCHEMA,
  outputSchema: CORE_UNIQUE_OUTPUT_SCHEMA,
});
