import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';

import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../catalog/core-policies.js';
import {
  CORE_CONDITION_CONFIG_SCHEMA,
  CORE_CONDITION_INPUT_SCHEMA,
  CORE_CONDITION_OUTPUT_SCHEMA,
} from './condition.schemas.js';

export const CORE_CONDITION_DEFINITION = Object.freeze({
  key: 'core.condition',
  version: CORE_INLINE_DEFINITION_VERSION,
});

const CORE_CONDITION_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_CONDITION_DEFINITION,
  execution: 'inline',
  family: 'logic',
  display: Object.freeze({
    name: 'Condition',
    description: 'Send the run down the true or false branch',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_CONDITION_CONFIG_SCHEMA),
  inputSchema: generateSchemaDocument(CORE_CONDITION_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_CONDITION_OUTPUT_SCHEMA),
  ports: Object.freeze({
    inputs: Object.freeze(['in']),
    outputs: Object.freeze(['true', 'false']),
  }),
  credentialRequirements: Object.freeze([]),
  connectionRequirements: Object.freeze([]),
  retryClass: 'safe',
  resourceClass: 'cpu',
  capabilities: Object.freeze([]),
  executor: CORE_CONDITION_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_CONDITION_REGISTRATION = Object.freeze({
  manifest: CORE_CONDITION_MANIFEST,
  assistantDisclosure: {
    config: { visible: [], masked: [] },
    inputs: { visible: ['condition'], masked: [] },
  } as const,
  configSchema: CORE_CONDITION_CONFIG_SCHEMA,
  inputSchema: CORE_CONDITION_INPUT_SCHEMA,
  outputSchema: CORE_CONDITION_OUTPUT_SCHEMA,
});
