import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';

import { CORE_BOUNDED_JSON_POLICY } from '../../catalog/core-policies.js';
import {
  CORE_VALIDATE_CONFIG_SCHEMA,
  CORE_VALIDATE_INPUT_SCHEMA,
  CORE_VALIDATE_OUTPUT_SCHEMA,
} from './validate.schemas.js';

export const CORE_VALIDATE_DEFINITION = Object.freeze({
  key: 'core.validate',
  version: CORE_INLINE_DEFINITION_VERSION,
});

const CORE_VALIDATE_RUNTIME_SEMANTICS = Object.freeze([
  'Validate rule paths use the browser-safe platform JSON path parser with own-property resolution and no wildcards or recursive descent.',
  'Validate rule IDs and enum scalar values are unique; enum has at most 32 values and enum strings are at most 256 UTF-8 bytes.',
  'Validate constraint fields require their declared value type, and each lower bound must be at most its matching upper bound.',
  'Validate paths are bounded to 512 UTF-8 bytes and 64 segments, and evaluation emits at most 16 fixed issues.',
  'Validate issue codes require their exact fixed versioned messages, with at most one issue per rule and no observed input values.',
  'Validate output valid is false when issues exist or evaluation is truncated; truncation requires exactly 16 issues and means remaining rules were not evaluated.',
  'Validate mismatch is a successful typed result; the output never echoes the observed input value.',
] as const);

const CORE_VALIDATE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_VALIDATE_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Validate',
    description: 'Check data against rules before continuing',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_VALIDATE_CONFIG_SCHEMA, {
    runtimeOnlySemantics: CORE_VALIDATE_RUNTIME_SEMANTICS,
  }),
  inputSchema: generateSchemaDocument(CORE_VALIDATE_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_VALIDATE_OUTPUT_SCHEMA, {
    runtimeOnlySemantics: CORE_VALIDATE_RUNTIME_SEMANTICS,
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
  executor: CORE_VALIDATE_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([CORE_BOUNDED_JSON_POLICY]),
});

export const CORE_VALIDATE_REGISTRATION = Object.freeze({
  manifest: CORE_VALIDATE_MANIFEST,
  assistantDisclosure: {
    config: { visible: ['rules'], masked: [] },
    inputs: { visible: [], masked: [], unlisted: 'visible' },
  } as const,
  configSchema: CORE_VALIDATE_CONFIG_SCHEMA,
  inputSchema: CORE_VALIDATE_INPUT_SCHEMA,
  outputSchema: CORE_VALIDATE_OUTPUT_SCHEMA,
});
