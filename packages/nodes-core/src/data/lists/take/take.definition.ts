import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_TAKE_CONFIG_SCHEMA,
  CORE_TAKE_INPUT_SCHEMA,
  CORE_TAKE_OUTPUT_SCHEMA,
} from './take.schemas.js';
export const CORE_TAKE_DEFINITION = Object.freeze({
  key: 'core.take',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Keep the first count items in original order; never mutate the input.',
] as const);
const CORE_TAKE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_TAKE_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Take first items',
    description: 'Keep the first N items in a list',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_TAKE_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_TAKE_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_TAKE_OUTPUT_SCHEMA, {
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
  executor: CORE_TAKE_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_TAKE_REGISTRATION = Object.freeze({
  manifest: CORE_TAKE_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['count'], masked: [] },
    inputs: { visible: ['items'], masked: [] },
  } as const,
  configSchema: CORE_TAKE_CONFIG_SCHEMA,
  inputSchema: CORE_TAKE_INPUT_SCHEMA,
  outputSchema: CORE_TAKE_OUTPUT_SCHEMA,
});
