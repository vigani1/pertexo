import type { WorkflowRunDaysQuery } from '@pertexo/contracts';
import { rethrowQueryFailure } from '@pertexo/database/primitives';
import { workflowRuns } from '@pertexo/database/schema';
import { and, asc, eq, sql } from 'drizzle-orm';
import type { ResourceTransaction } from '../../../shared/access/folder-access.types.js';
import { workflowScopeSql } from '../../../shared/access/folder-scope.repository.js';
import { ordinaryRunSql } from '../../../shared/run-records/run-retention.repository.js';

export function readDailyRunCounts(
  transaction: ResourceTransaction,
  { from, before, timeZone, workflowId }: WorkflowRunDaysQuery,
) {
  const localDay = sql`(${workflowRuns.createdAt} at time zone ${timeZone})::date`;
  // Bound the indexed scan in UTC. Checking the local date separately also
  // covers time zones that skip or repeat midnight when the clocks change.
  return transaction.db
    .select({
      day: sql<string>`to_char(${localDay}, 'YYYY-MM-DD')`.as('day'),
      runs: sql<number>`count(*)::integer`,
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
        sql`${workflowRuns.createdAt} >= ((${from}::date - 1)::timestamp at time zone 'UTC')`,
        sql`${workflowRuns.createdAt} < ((${before}::date + 1)::timestamp at time zone 'UTC')`,
        sql`${localDay} >= ${from}::date`,
        sql`${localDay} < ${before}::date`,
      ),
    )
    .groupBy(sql.identifier('day'))
    .orderBy(asc(sql.identifier('day')))
    .catch(rethrowQueryFailure);
}
