import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_FILTER_CONFIG_SCHEMA,
  CORE_FILTER_INPUT_SCHEMA,
  CORE_FILTER_OUTPUT_SCHEMA,
} from './filter.schemas.js';
export const CORE_FILTER_DEFINITION = Object.freeze({
  key: 'core.filter',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Equality is strict scalar equality; numeric comparisons require numbers and contains requires strings. No coercion or regular expressions.',
  'Missing fields never match comparisons; exists includes null and not_exists selects only missing paths. Kept items retain original order.',
] as const);
const CORE_FILTER_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_FILTER_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Filter items',
    description: 'Keep items that match a field or value',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_FILTER_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_FILTER_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_FILTER_OUTPUT_SCHEMA, {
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
  executor: CORE_FILTER_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_FILTER_REGISTRATION = Object.freeze({
  manifest: CORE_FILTER_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['path', 'operator'], masked: [] },
    inputs: { visible: ['items', 'value'], masked: [] },
  } as const,
  configSchema: CORE_FILTER_CONFIG_SCHEMA,
  inputSchema: CORE_FILTER_INPUT_SCHEMA,
  outputSchema: CORE_FILTER_OUTPUT_SCHEMA,
});
