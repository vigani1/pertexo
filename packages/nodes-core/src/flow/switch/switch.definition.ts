import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import { SWITCH_CASE_PORTS } from '@pertexo/workflow-model';

import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../catalog/core-policies.js';
import {
  CORE_SWITCH_CONFIG_SCHEMA,
  CORE_SWITCH_INPUT_SCHEMA,
  CORE_SWITCH_OUTPUT_SCHEMA,
} from './switch.schemas.js';

export const CORE_SWITCH_DEFINITION = Object.freeze({
  key: 'core.switch',
  version: CORE_INLINE_DEFINITION_VERSION,
});

const CORE_SWITCH_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_SWITCH_DEFINITION,
  execution: 'inline',
  family: 'logic',
  display: Object.freeze({
    name: 'Switch',
    description: 'Route the run to one of several cases',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_SWITCH_CONFIG_SCHEMA),
  inputSchema: generateSchemaDocument(CORE_SWITCH_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_SWITCH_OUTPUT_SCHEMA),
  ports: Object.freeze({
    inputs: Object.freeze(['in']),
    outputs: Object.freeze([...SWITCH_CASE_PORTS, 'default']),
  }),
  credentialRequirements: Object.freeze([]),
  connectionRequirements: Object.freeze([]),
  retryClass: 'safe',
  resourceClass: 'cpu',
  capabilities: Object.freeze([]),
  executor: CORE_SWITCH_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_SWITCH_REGISTRATION = Object.freeze({
  manifest: CORE_SWITCH_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['cases'], masked: [] },
    inputs: { visible: ['value'], masked: [] },
  } as const,
  configSchema: CORE_SWITCH_CONFIG_SCHEMA,
  inputSchema: CORE_SWITCH_INPUT_SCHEMA,
  outputSchema: CORE_SWITCH_OUTPUT_SCHEMA,
});
