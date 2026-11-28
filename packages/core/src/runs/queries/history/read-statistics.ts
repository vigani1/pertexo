import type { Pool } from 'pg';
import type { WorkflowRunDaysQuery } from '@pertexo/contracts';
import type { WorkspaceActor } from '../../../shared/access/workspace-access.js';
import { readDailyRunCounts } from './daily-counts.repository.js';
import { withRetainedRunRead } from '../../access.js';
import { readWorkflowRunStatisticsRows } from './statistics.repository.js';
const WORKFLOW_RUN_STATISTICS_STATEMENT_TIMEOUT_MILLIS = 2_000;
export function readWorkflowRunStatistics(
  pool: Pool,
  input: Parameters<typeof readWorkflowRunStatisticsRows>[1],
) {
  return withRetainedRunRead(
    pool,
    input,
    (transaction) => readWorkflowRunStatisticsRows(transaction, input),
    WORKFLOW_RUN_STATISTICS_STATEMENT_TIMEOUT_MILLIS,
  );
}

export function readWorkflowRunDays(
  pool: Pool,
  input: WorkspaceActor & WorkflowRunDaysQuery,
) {
  return withRetainedRunRead(
    pool,
    input,
    async (transaction) => ({
      items: await readDailyRunCounts(transaction, input),
    }),
    WORKFLOW_RUN_STATISTICS_STATEMENT_TIMEOUT_MILLIS,
  );
}
