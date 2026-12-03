import {
  AGENT_STEP,
  AGENT_TOOL_LIMITS,
  type AgentConfig,
} from '@pertexo/workflow-model';
import type { z } from 'zod';
import { registerProviderExecutor } from '../../providers/provider-executor.js';
import type { ModelClient } from '../model-client.js';
import { runAgentTurn } from '../run-model.js';
import type { agentTurnInputSchema } from './agent.definition.js';

export function createAgentExecutor(
  client: ModelClient,
  now: () => number = Date.now,
) {
  return registerProviderExecutor(AGENT_STEP, undefined, async (invocation) => {
    const { model } = invocation.config as AgentConfig;
    const { prompt, input, history, tools } = invocation.input as z.output<
      typeof agentTurnInputSchema
    >;
    return runAgentTurn(
      {
        client,
        invocation,
        config: {
          mode: 'text',
          model,
          maxOutputTokens: AGENT_TOOL_LIMITS.outputTokens,
        },
        prompt:
          input === undefined
            ? prompt
            : `${prompt}\n\nInput:\n${JSON.stringify(input)}`,
        purpose: 'ai.agent.execute',
        now,
      },
      {
        tools,
        history,
      },
    );
  });
}
