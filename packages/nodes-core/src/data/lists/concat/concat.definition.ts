import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_CONCAT_CONFIG_SCHEMA,
  CORE_CONCAT_INPUT_SCHEMA,
  CORE_CONCAT_OUTPUT_SCHEMA,
} from './concat.schemas.js';
export const CORE_CONCAT_DEFINITION = Object.freeze({
  key: 'core.concat',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Append otherItems after items, preserving order and duplicates; reject a combined length above the collection cap.',
] as const);
const CORE_CONCAT_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_CONCAT_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Concatenate lists',
    description: 'Append a second list, keeping order and duplicates',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_CONCAT_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_CONCAT_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_CONCAT_OUTPUT_SCHEMA, {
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
  executor: CORE_CONCAT_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_CONCAT_REGISTRATION = Object.freeze({
  manifest: CORE_CONCAT_MANIFEST,
  assistantDisclosure: {
    config: { visible: [], masked: [] },
    inputs: { visible: ['items', 'otherItems'], masked: [] },
  } as const,
  configSchema: CORE_CONCAT_CONFIG_SCHEMA,
  inputSchema: CORE_CONCAT_INPUT_SCHEMA,
  outputSchema: CORE_CONCAT_OUTPUT_SCHEMA,
});
