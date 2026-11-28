import { emptyRunCounts } from '../counts.js';
import {
  readTrendBounds,
  readTrendDays,
  readTrendRankings,
  type TrendDay,
  type TrendRanking,
} from './trends.repository.js';
import {
  RUN_STATUSES,
  USAGE_TREND_PERIOD_DAYS,
  USAGE_TREND_RANKED_WORKFLOWS,
} from '@pertexo/workflow-model';
import { USAGE_READ_STATEMENT_TIMEOUT_MILLIS } from './capacity.js';
import type { Pool } from 'pg';
import type { UsageTrendPeriod, UsageTrendsResponse } from '@pertexo/contracts';
import { WorkspaceAccessDeniedError } from '../../../shared/access/workspace-access.errors.js';
import { withRetainedRunRead } from '../../access.js';

export type UsageTrendsInput = Readonly<{
  workspaceId: string;
  actorId: string;
  period: UsageTrendPeriod;
  timeZone?: string | undefined;
  range?: Readonly<{ from: string; before: string }> | undefined;
  includeWorkflowNames: boolean;
  signal?: AbortSignal;
}>;
type Elapsed = UsageTrendsResponse['elapsed'];
function elapsed(row: TrendDay): Elapsed {
  return {
    measuredRuns: row.measured_runs,
    averageMs: row.average_ms,
    slowestMs: row.slowest_ms,
  };
}

/** Two bounded workspace/date-range scans in one read-only snapshot; no run values. */
export function readUsageTrends(
  pool: Pool,
  input: UsageTrendsInput,
): Promise<UsageTrendsResponse> {
  return withRetainedRunRead(
    pool,
    input,
    async (transaction) => {
      const length = USAGE_TREND_PERIOD_DAYS[input.period];
      const [bounds] = await readTrendBounds(
        transaction,
        length,
        input.timeZone ?? 'UTC',
        input.range,
      );
      if (bounds === undefined) throw new WorkspaceAccessDeniedError();
      const daily = await readTrendDays(transaction, bounds);
      const rankings = await readTrendRankings(transaction, {
        bounds,
        includeWorkflowNames: input.includeWorkflowNames,
      });
      const days = daily.map((row) => ({
        day: row.day,
        total: row.total,
        byStatus: row.by_status,
        elapsed: elapsed(row),
      }));
      const byStatus = emptyRunCounts();
      let total = 0,
        measured = 0,
        sum = 0;
      let slowest: number | null = null;
      for (const row of daily) {
        total += row.total;
        for (const status of RUN_STATUSES)
          byStatus[status] += row.by_status[status];
        measured += row.measured_runs;
        if (row.average_ms !== null) sum += row.average_ms * row.measured_runs;
        if (row.slowest_ms !== null)
          slowest = Math.max(slowest ?? 0, row.slowest_ms);
      }
      const project = (row: TrendRanking) => ({
        workflowId: row.workflow_id,
        workflowName: row.workflow_name,
        runs: row.runs,
        failures: row.failures,
      });
      return {
        period: input.period,
        asOf: bounds.as_of,
        from: bounds.from_at,
        before: bounds.before_at,
        coverageFrom: bounds.coverage_from,
        total,
        byStatus,
        elapsed: {
          measuredRuns: measured,
          averageMs: measured === 0 ? null : sum / measured,
          slowestMs: slowest,
        },
        days,
        busiest: rankings
          .filter((row) => row.runs_rank <= USAGE_TREND_RANKED_WORKFLOWS)
          .sort((a, b) => a.runs_rank - b.runs_rank)
          .map(project),
        mostFailures: rankings
          .filter(
            (row) =>
              row.failures > 0 &&
              row.failures_rank <= USAGE_TREND_RANKED_WORKFLOWS,
          )
          .sort((a, b) => a.failures_rank - b.failures_rank)
          .map(project),
      };
    },
    USAGE_READ_STATEMENT_TIMEOUT_MILLIS,
  );
}
