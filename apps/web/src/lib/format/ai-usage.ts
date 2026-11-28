import type { AiStepUsage } from '@pertexo/contracts';
import { formatCount } from '@/lib/format/count';

export function formatAiStepUsage(usage: AiStepUsage): string {
  const tokens =
    usage.tokens === null
      ? 'Token count unavailable'
      : formatCount(usage.tokens, 'token');
  return usage.kind === 'agent'
    ? `${formatCount(usage.toolCalls, 'tool call')} · ${tokens}`
    : tokens;
}
