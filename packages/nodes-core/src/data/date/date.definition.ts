import { CORE_INLINE_DEFINITION_VERSION } from '@pertexo/workflow-model';
import { generateSchemaDocument, type NodeManifest } from '@pertexo/node-sdk';
import {
  CORE_BOUNDED_JSON_POLICY,
  CORE_JSONATA_POLICY,
} from '../../catalog/core-policies.js';
import {
  CORE_DATE_CONFIG_SCHEMA,
  CORE_DATE_INPUT_SCHEMA,
  CORE_DATE_OUTPUT_SCHEMA,
} from './date.schemas.js';
export const CORE_DATE_DEFINITION = Object.freeze({
  key: 'core.date',
  version: CORE_INLINE_DEFINITION_VERSION,
});
const semantics = Object.freeze([
  'Convert only integer epoch milliseconds, plain YYYY-MM-DD dates read as midnight UTC, or valid four-digit-year calendar timestamps with an explicit numeric offset or Z and at most 3 fractional digits.',
  'Named formats and IANA timezone conversion use explicit Gregorian/Latin/h23 Intl parts; ISO offsets have minute precision. No local-time inference or free pattern language.',
  'Signed durations use elapsed UTC minutes/hours/days/weeks; UTC calendar months clamp at month end.',
  'UTC instant must stay in years 0000 through 9999; The to_iso operation uses UTC and three fractional digits; zoned ISO preserves the same instant with its actual offset. Invalid-day rollover, leap seconds and local-time inference are forbidden.',
  'to_iso accepts epoch milliseconds, plain dates and offset timestamps alike.',
] as const);
const CORE_DATE_MANIFEST: NodeManifest = Object.freeze({
  definition: CORE_DATE_DEFINITION,
  execution: 'inline',
  family: 'transform',
  display: Object.freeze({
    name: 'Convert date',
    description: 'Format timestamps, convert time zones or add a duration',
  }),
  configVersion: 1,
  configSchema: generateSchemaDocument(CORE_DATE_CONFIG_SCHEMA, {
    runtimeOnlySemantics: semantics,
  }),
  inputSchema: generateSchemaDocument(CORE_DATE_INPUT_SCHEMA),
  outputSchema: generateSchemaDocument(CORE_DATE_OUTPUT_SCHEMA, {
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
  executor: CORE_DATE_DEFINITION,
  executorAbi: 1,
  policyReferences: Object.freeze([
    CORE_BOUNDED_JSON_POLICY,
    CORE_JSONATA_POLICY,
  ]),
});

export const CORE_DATE_REGISTRATION = Object.freeze({
  manifest: CORE_DATE_MANIFEST,
  assistantDisclosure: {
    config: {
      visible: ['operation', 'format', 'timeZone', 'unit'],
      masked: [],
    },
    inputs: { visible: ['value', 'amount'], masked: [] },
  } as const,
  configSchema: CORE_DATE_CONFIG_SCHEMA,
  inputSchema: CORE_DATE_INPUT_SCHEMA,
  outputSchema: CORE_DATE_OUTPUT_SCHEMA,
});
