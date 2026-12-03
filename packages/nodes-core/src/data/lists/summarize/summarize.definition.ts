import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../../catalog/core-policies.js';
import { COLLECTION_SEMANTICS } from '../collection.schemas.js';
import {
  CORE_SUMMARIZE_CONFIG_SCHEMA,
  CORE_SUMMARIZE_INPUT_SCHEMA,
  CORE_SUMMARIZE_OUTPUT_SCHEMA,
} from './summarize.schemas.js';
export const CORE_SUMMARIZE_DEFINITION = Object.freeze({
  key: 'core.summarize',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  ...COLLECTION_SEMANTICS,
  'Finite IEEE-754 numeric aggregation uses input order; unsafe integer operands/intermediate results and non-finite arithmetic fail without rounding.',
  'Groups have scalar keys and first-seen order. Missing/null numbers or absent group keys fail or skip; wrong types always fail.',
  'Empty ungrouped input produces one null-key zero-count/sum group with null min/max/average. Empty grouped input produces no groups.',
] as const);
const CORE_SUMMARIZE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_SUMMARIZE_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Summarize items',
    description: 'Count and total numbers, optionally by group',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_SUMMARIZE_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_SUMMARIZE_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_SUMMARIZE_OUTPUT_SCHEMA, {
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
  executor: CORE_SUMMARIZE_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_SUMMARIZE_REGISTRATION = Object.freeze({
  manifest: CORE_SUMMARIZE_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['valuePath', 'groupBy', 'missing'], masked: [] },
    inputs: { visible: ['items'], masked: [] },
  } as const,
  configSchema: CORE_SUMMARIZE_CONFIG_SCHEMA,
  inputSchema: CORE_SUMMARIZE_INPUT_SCHEMA,
  outputSchema: CORE_SUMMARIZE_OUTPUT_SCHEMA,
});
