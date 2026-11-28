import type { UsageTrendsResponse } from '@pertexo/contracts';

export const RECENT_USAGE_DAYS = 7;

export function countFailureOutcomes(counts: UsageTrendsResponse['byStatus']) {
  return counts.failed + counts.timed_out + counts.outcome_unknown;
}
