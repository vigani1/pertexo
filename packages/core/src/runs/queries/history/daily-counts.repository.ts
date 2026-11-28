import type { WorkflowRunDaysQuery } from '@pertexo/contracts';
import { rethrowQueryFailure } from '@pertexo/database/primitives';
import { workflowRuns } from '@pertexo/database/schema';
import { ACTIVE_RUN_STATUSES } from '@pertexo/workflow-model';
import { and, asc, eq, notInArray, sql, type SQLWrapper } from 'drizzle-orm';
import type { ResourceTransaction } from '../../../shared/access/folder-access.types.js';
import { workflowScopeSql } from '../../../shared/access/folder-scope.repository.js';
import { ordinaryRunSql } from '../../../shared/run-records/run-retention.repository.js';

export function readDailyRunCounts(
  transaction: ResourceTransaction,
  { from, before, timeZone, workflowId }: WorkflowRunDaysQuery,
) {
  const localDay = runCreationDay(sql`${timeZone}`);
  return transaction.db
    .select({
      day: sql<string>`to_char(${localDay}, 'YYYY-MM-DD')`.as('day'),
      runs: sql<number>`count(*)::integer`,
      finished: sql<number>`count(*) filter (where ${notInArray(workflowRuns.status, [...ACTIVE_RUN_STATUSES])})::integer`,
      failed: sql<number>`count(*) filter (where ${workflowRuns.status} = 'failed')::integer`,
    })
    .from(workflowRuns)
    .where(
      and(
        eq(workflowRuns.workspaceId, transaction.workspaceId),
        ordinaryRunSql('workflow_runs'),
        workflowScopeSql(
          transaction.resources,
          sql`${workflowRuns.workflowId}`,
          'run:read',
        ),
        workflowId === undefined
          ? undefined
          : eq(workflowRuns.workflowId, workflowId),
        ...runCreationDayRange(localDay, sql`${from}`, sql`${before}`),
      ),
    )
    .groupBy(({ day }) => day)
    .orderBy(({ day }) => asc(day))
    .catch(rethrowQueryFailure);
}

export function runCreationDay(timeZone: SQLWrapper) {
  return sql`(${workflowRuns.createdAt} at time zone ${timeZone})::date`;
}

export function runCreationDayRange(
  localDay: SQLWrapper,
  from: SQLWrapper,
  before: SQLWrapper,
) {
  // Bound the indexed scan in UTC, then check the local date for zones
  // that skip or repeat midnight when the clocks change.
  return [
    sql`${workflowRuns.createdAt} >= ((${from}::date - 1)::timestamp at time zone 'UTC')`,
    sql`${workflowRuns.createdAt} < ((${before}::date + 1)::timestamp at time zone 'UTC')`,
    sql`${localDay} >= ${from}::date`,
    sql`${localDay} < ${before}::date`,
  ];
}
