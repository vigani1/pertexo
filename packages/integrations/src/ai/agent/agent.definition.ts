import {
  boundedNodeJsonRecordSchema,
  generateSchemaDocument,
  type NodeManifest,
} from '@pertexo/node-sdk';
import { DISPATCH_AWARE_EXECUTOR_ABI_VERSION } from '@pertexo/node-sdk/server';
import {
  AGENT_STEP,
  AGENT_SLACK_CONNECTION_SLOT,
  AGENT_TOOL_LIMITS,
  agentMappedInputSchema,
  agentConfigSchema,
  agentToolCallSchema,
  agentTurnOutputSchema,
  type AgentToolConfig,
} from '@pertexo/workflow-model';
import { z } from 'zod';
import {
  slackChannelIdSchema,
  slackSendMessageConfigSchema,
} from '../../slack/send-message/send-message.schemas.js';
import {
  MODEL_AUTH_TYPE,
  MODEL_PROVIDER_KEY,
} from '../connections.definition.js';

export const agentTurnInputSchema = agentMappedInputSchema.extend({
  history: z
    .array(z.strictObject({ call: agentToolCallSchema, result: z.json() }))
    .max(AGENT_TOOL_LIMITS.historyEntries),
  tools: z
    .array(
      z.strictObject({
        name: z.string(),
        description: z.string(),
        inputSchema: boundedNodeJsonRecordSchema,
      }),
    )
    .min(1)
    .max(AGENT_TOOL_LIMITS.tools),
});

const multiToolConfig = agentConfigSchema.superRefine(({ tools }, context) => {
  for (const [index, { config }] of tools.entries())
    checkSlackToolSetup(config, ['tools', index, 'config'], context);
});

function checkSlackToolSetup(
  config: AgentToolConfig['config'],
  path: readonly (string | number)[],
  context: z.RefinementCtx,
): void {
  if (!('channelId' in config)) return;
  if (!slackChannelIdSchema.safeParse(config.channelId).success)
    context.addIssue({
      code: 'custom',
      path: [...path, 'channelId'],
      message: 'Choose a Slack channel.',
    });
  if (
    !slackSendMessageConfigSchema.safeParse({
      timeoutMillis: config.timeoutMillis,
    }).success
  )
    context.addIssue({
      code: 'custom',
      path: [...path, 'timeoutMillis'],
      message: 'Use a supported Slack request timeout.',
    });
}

export const AGENT_REGISTRATION = Object.freeze({
  assistantDisclosure: {
    config: { visible: ['model', 'timeoutMillis'], masked: ['tools'] },
    inputs: { visible: ['prompt', 'input', 'history', 'tools'], masked: [] },
  } as const,
  configSchema: multiToolConfig,
  inputSchema: agentTurnInputSchema,
  outputSchema: agentTurnOutputSchema,
  manifest: Object.freeze({
    definition: AGENT_STEP,
    executor: AGENT_STEP,
    family: 'action',
    display: {
      name: 'Agent',
      description: 'Use a model with workspace tools',
      sideEffect:
        'The mapped task and input, tool schemas and bounded tool results enter the model request.',
    },
    configVersion: 1,
    configSchema: generateSchemaDocument(multiToolConfig),
    inputSchema: generateSchemaDocument(agentTurnInputSchema),
    outputSchema: generateSchemaDocument(agentTurnOutputSchema),
    ports: { inputs: ['in'], outputs: ['out'] },
    credentialRequirements: [MODEL_AUTH_TYPE],
    connectionRequirements: [MODEL_AUTH_TYPE, AGENT_SLACK_CONNECTION_SLOT],
    optionalConnections: [AGENT_SLACK_CONNECTION_SLOT],
    integration: { providerKey: MODEL_PROVIDER_KEY, operationKey: 'agent' },
    retryClass: 'safe',
    resourceClass: 'io',
    capabilities: ['external_http', 'side_effect_disclosure'],
    executorAbi: DISPATCH_AWARE_EXECUTOR_ABI_VERSION,
    policyReferences: [],
  }) satisfies NodeManifest,
});
