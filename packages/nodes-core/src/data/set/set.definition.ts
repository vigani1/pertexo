import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';

import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../catalog/core-policies.js';
import {
  CORE_SET_CONFIG_SCHEMA,
  CORE_SET_INPUT_SCHEMA,
  CORE_SET_OUTPUT_SCHEMA,
} from './set.schemas.js';

export const CORE_SET_DEFINITION = Object.freeze({
  key: 'core.set',
  version: CORE_INLINE_DEFINITION_VERSION,
});

const CORE_SET_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_SET_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Set fields',
    description: 'Build an object from mapped values',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_SET_CONFIG_SCHEMA),
  inputSchema: generateSchemaDocument(CORE_SET_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_SET_OUTPUT_SCHEMA),
  ports: Object.freeze({
    inputs: Object.freeze(['in']),
    outputs: Object.freeze(['out']),
  }),
  credentialRequirements: Object.freeze([]),
  connectionRequirements: Object.freeze([]),
  retryClass: 'safe',
  resourceClass: 'cpu',
  capabilities: Object.freeze([]),
  executor: CORE_SET_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_SET_REGISTRATION = Object.freeze({
  manifest: CORE_SET_MANIFEST,
  assistantDisclosure: {
    config: { visible: [], masked: [] },
    inputs: { visible: [], masked: [], unlisted: 'visible' },
  } as const,
  configSchema: CORE_SET_CONFIG_SCHEMA,
  inputSchema: CORE_SET_INPUT_SCHEMA,
  outputSchema: CORE_SET_OUTPUT_SCHEMA,
});
