import type { AiStepUsage } from '@pertexo/contracts';
import { modelUsageSchema } from '@pertexo/node-sdk';
import type { ResourceTransaction } from '../../shared/access/folder-access.types.js';
import { decodeStoredValue } from '../../shared/stored-values.js';
import { readAgentWork, readRunModelUsage } from './ai-usage.repository.js';

export async function readAiUsage(
  transaction: ResourceTransaction,
  runId: string,
) {
  const modelRows = await readRunModelUsage(transaction, runId);
  const children = await readAgentWork(transaction, runId);
  const tokens = new Map<string, number | null>();
  for (const { invocationKey, usage } of modelRows) {
    const recorded = decodeStoredValue(() => modelUsageSchema.parse(usage));
    tokens.set(
      invocationKey,
      addTokens(
        tokens.get(invocationKey),
        addTokens(recorded.inputTokens, recorded.outputTokens),
      ),
    );
  }
  const agents = new Map<
    string,
    { tokens: number | null | undefined; toolCalls: number }
  >();
  for (const { invocationKey, parent, kind } of children) {
    const usage = agents.get(parent) ?? { tokens: undefined, toolCalls: 0 };
    if (kind === 'tool_call') usage.toolCalls += 1;
    else
      usage.tokens = addTokens(usage.tokens, tokens.get(invocationKey) ?? null);
    agents.set(parent, usage);
    tokens.delete(invocationKey);
  }
  const results = new Map<string, AiStepUsage>();
  for (const [key, usedTokens] of tokens)
    results.set(key, { kind: 'model', tokens: usedTokens });
  for (const [key, usage] of agents)
    results.set(key, {
      kind: 'agent',
      toolCalls: usage.toolCalls,
      tokens: usage.tokens ?? null,
    });
  return results;
}

function addTokens(left: number | null | undefined, right: number | null) {
  const total = (left ?? 0) + (right ?? 0);
  return left === null || right === null || !Number.isSafeInteger(total)
    ? null
    : total;
}
