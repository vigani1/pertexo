import {
  type AgentToolCall,
  agentFinalOutputSchema,
  agentToolCallSchema,
  type JsonValue,
} from '@pertexo/workflow-model';
import { isJsonRecord, operationError } from '../input-checks/engine-values.js';
import { hasExactFields } from '../input-checks/exact-fields.js';
import { settleAgentModelTurn } from './settle-agent-work.js';
import { settleAgentTurnUsage } from './agent-budget.js';
import type {
  AgentAttemptReceipt,
  AgentContinuation,
} from './agent-continuation.js';

export function readAgentModelReceipt(
  outputs: readonly JsonValue[],
  invocationKey: string,
  output: AgentAttemptReceipt,
) {
  const material = outputs.find(
    (item) =>
      isJsonRecord(item) &&
      item.attemptId === output.attemptId &&
      item.invocationKey === invocationKey,
  );
  const record = isJsonRecord(material) ? material : undefined;
  const parsed = parseStoredAgentTurn(record?.value);
  if (parsed === undefined)
    operationError('observation_invalid', 'Agent model receipt is invalid');
  const reported =
    typeof record?.inputTokens === 'number' &&
    typeof record.outputTokens === 'number'
      ? { inputTokens: record.inputTokens, outputTokens: record.outputTokens }
      : undefined;
  return 'proposal' in parsed
    ? {
        kind: 'proposal' as const,
        call: parsed.proposal,
        admission: parsed.admission,
        output,
        usage: reported,
      }
    : { kind: 'final' as const, value: parsed, output, usage: reported };
}

type Admission =
  | Readonly<{ kind: 'accepted'; input: JsonValue }>
  | Readonly<{ kind: 'refused' }>;
type StoredAgentTurn =
  | Readonly<{ text: string }>
  | Readonly<{ proposal: AgentToolCall; admission: Admission }>;

export function parseStoredAgentTurn(
  value: unknown,
): StoredAgentTurn | undefined {
  if (!isJsonRecord(value)) return undefined;
  if (!hasExactFields(value, ['proposal', 'admission']))
    return agentFinalOutputSchema.safeParse(value).data;
  const { admission } = value;
  if (!isJsonRecord(admission)) return undefined;
  const proposal = agentToolCallSchema.safeParse(value.proposal).data;
  if (proposal === undefined) return undefined;
  if (admission.kind === 'refused' && hasExactFields(admission, ['kind']))
    return { proposal, admission: { kind: 'refused' } };
  if (
    admission.kind === 'accepted' &&
    hasExactFields(admission, ['kind', 'input']) &&
    admission.input !== undefined
  )
    return {
      proposal,
      admission: { kind: 'accepted', input: admission.input },
    };
  return undefined;
}

export function settleModelReceipt(
  agent: AgentContinuation,
  receipt: ReturnType<typeof readAgentModelReceipt>,
  tool: Readonly<{ alias: string }> | undefined,
) {
  const usage = settleAgentTurnUsage(agent, receipt.usage);
  if (usage.kind === 'refused') return usage;
  const decision = settleAgentModelTurn(
    { ...agent, budget: usage.budget },
    receipt,
    tool?.alias ?? '',
  );
  if (
    decision.kind !== 'continue' ||
    decision.agent.phase.kind !== 'proposed_call' ||
    tool === undefined
  )
    return decision;
  return {
    ...decision,
    agent: {
      ...decision.agent,
      phase: { ...decision.agent.phase, toolAlias: tool.alias },
    },
  };
}
