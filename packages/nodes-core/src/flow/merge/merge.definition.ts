import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';

import { PARALLEL_BRANCH_PORTS } from '@pertexo/workflow-model';
import { CORE_BOUNDED_JSON_POLICY } from '../../catalog/core-policies.js';
import {
  CORE_MERGE_CONFIG_SCHEMA,
  CORE_MERGE_INPUT_SCHEMA,
  CORE_MERGE_OUTPUT_SCHEMA,
} from './merge.schemas.js';

const MERGE_LEDGER_SEMANTICS =
  'The ledger is non-empty, selected branch IDs are unique and canonically ordered, and every selected branch is an arrived ledger member.';

export const CORE_MERGE_DEFINITION = Object.freeze({
  key: 'core.merge',
  version: CORE_INLINE_DEFINITION_VERSION,
});

const CORE_MERGE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_MERGE_DEFINITION,
  execution: 'inline',
  family: 'logic',
  display: Object.freeze({
    name: 'Merge',
    description: 'Wait for parallel branches and pass on what each produced',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_MERGE_CONFIG_SCHEMA),
  inputSchema: generateSchemaDocument(CORE_MERGE_INPUT_SCHEMA, {
    runtimeOnlySemantics: [MERGE_LEDGER_SEMANTICS],
  }),
  outputSchema: generateSchemaDocument(CORE_MERGE_OUTPUT_SCHEMA, {
    runtimeOnlySemantics: [MERGE_LEDGER_SEMANTICS],
  }),
  ports: Object.freeze({
    inputs: PARALLEL_BRANCH_PORTS,
    outputs: Object.freeze(['out']),
  }),
  credentialRequirements: Object.freeze([]),
  connectionRequirements: Object.freeze([]),
  retryClass: 'safe',
  resourceClass: 'cpu',
  capabilities: Object.freeze([]),
  executor: CORE_MERGE_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([CORE_BOUNDED_JSON_POLICY]),
});

export const CORE_MERGE_REGISTRATION = Object.freeze({
  manifest: CORE_MERGE_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['parallelNodeId', 'policy'], masked: [] },
    inputs: { visible: ['ledger', 'selectedBranchIds'], masked: [] },
  } as const,
  configSchema: CORE_MERGE_CONFIG_SCHEMA,
  inputSchema: CORE_MERGE_INPUT_SCHEMA,
  outputSchema: CORE_MERGE_OUTPUT_SCHEMA,
});
