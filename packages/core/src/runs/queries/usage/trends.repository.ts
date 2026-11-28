import { USAGE_TREND_RANKED_WORKFLOWS } from '@pertexo/workflow-model';
import { DAY_INTERVAL } from '../../../shared/sql-intervals.repository.js';
import {
  and,
  asc,
  eq,
  gte,
  gt,
  inArray,
  lt,
  lte,
  or,
  sql,
  type SQLWrapper,
} from 'drizzle-orm';
import { workspaces, workflows, workflowRuns } from '@pertexo/database/schema';
import { rethrowQueryFailure } from '@pertexo/database/primitives';
import type { ResourceTransaction } from '../../../shared/access/folder-access.types.js';
import { workflowScopeSql } from '../../../shared/access/folder-scope.repository.js';
import { UNPURGED_WORKSPACE_STATUSES } from '@pertexo/policy';
import { ordinaryRunSql } from '../../../shared/run-records/run-retention.repository.js';
import { emptyRunCounts, type RunStatusCounts } from '../counts.js';

const timestamp = (expression: SQLWrapper) =>
  sql<string>`to_char(${expression} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`;

function localDayStart(day: SQLWrapper, zone: SQLWrapper) {
  const midnight = sql`(${day})::timestamp`;
  const resolved = sql`(${midnight} at time zone ${zone})`;
  const previousMidnight = sql`((${day})::date - 1)::timestamp at time zone ${zone}`;
  const withPreviousOffset = sql`(((${previousMidnight}) at time zone 'UTC' + ${DAY_INTERVAL}) at time zone 'UTC')`;
  // PostgreSQL can choose the later occurrence when midnight repeats. Keep
  // the earlier instant if the offset from the previous day also maps there.
  return sql`(case when ${withPreviousOffset} at time zone ${zone} = ${midnight}
    then least(${resolved}, ${withPreviousOffset}) else ${resolved} end)`;
}

export function readTrendBounds(
  { db, workspaceId }: ResourceTransaction,
  days: number,
  timeZone: string,
  range: Readonly<{ from: string; before: string }> | undefined,
) {
  const now = sql`transaction_timestamp()`;
  const zone = sql`${timeZone}::text`;
  const today = sql`(${now} at time zone ${zone})::date`;
  const from =
    range === undefined
      ? sql`${today} - (${days}::integer - 1)`
      : sql`${range.from}::date`;
  const before =
    range === undefined ? sql`${today} + 1` : sql`${range.before}::date`;
  const fromAt = localDayStart(from, zone);
  const beforeAt = localDayStart(before, zone);
  return db
    .select({
      as_of: timestamp(now),
      from_at: timestamp(fromAt),
      before_at: timestamp(sql`least(${now}, ${beforeAt})`),
      from_day: sql<string>`to_char((${from})::date, 'YYYY-MM-DD')`,
      before_day: sql<string>`to_char((${before})::date, 'YYYY-MM-DD')`,
      time_zone: sql<string>`${zone}`,
      coverage_from: timestamp(
        sql`greatest(${workspaces.createdAt},${fromAt})`,
      ),
    })
    .from(workspaces)
    .where(
      and(
        eq(workspaces.id, workspaceId),
        inArray(workspaces.status, UNPURGED_WORKSPACE_STATUSES),
      ),
    )
    .catch(rethrowQueryFailure);
}
type TrendBounds = Awaited<ReturnType<typeof readTrendBounds>>[number];
function windowRuns(
  { db, workspaceId, resources }: ResourceTransaction,
  bounds: TrendBounds,
) {
  return db.$with('window_runs').as(
    db
      .select({
        id: workflowRuns.id,
        workflow_id: workflowRuns.workflowId,
        status: workflowRuns.status,
        created_at: workflowRuns.createdAt,
        started_at: workflowRuns.startedAt,
        completed_at: workflowRuns.completedAt,
      })
      .from(workflowRuns)
      .where(
        and(
          eq(workflowRuns.workspaceId, workspaceId),
          ordinaryRunSql('workflow_runs'),
          gte(workflowRuns.createdAt, sql`${bounds.from_at}::timestamptz`),
          lt(workflowRuns.createdAt, sql`${bounds.before_at}::timestamptz`),
          workflowScopeSql(
            resources,
            sql`${workflowRuns.workflowId}`,
            'run:read',
          ),
        ),
      ),
  );
}
function statusCounts(status: SQLWrapper) {
  const fields = Object.keys(emptyRunCounts()).flatMap((value) => [
    sql`${value}::text`,
    sql`count(*) filter(where ${status}=${value})::integer`,
  ]);
  return sql<RunStatusCounts>`jsonb_build_object(${sql.join(fields, sql`,`)})`;
}
export function readTrendDays(
  transaction: ResourceTransaction,
  bounds: TrendBounds,
) {
  const { db } = transaction;
  const window = windowRuns(transaction, bounds);
  const elapsed = sql<
    number | null
  >`case when ${window.status} not in ('queued','running','waiting') then extract(epoch from (${window.completed_at}-${window.started_at}))*1000 end`;
  const localDay = sql<string>`(${window.created_at} at time zone ${bounds.time_zone})::date`;
  const daily = db.$with('daily').as(
    db
      .select({
        local_day: localDay.as('trend_day'),
        total: sql<number>`count(*)::integer`.as('total'),
        by_status: statusCounts(window.status).as('by_status'),
        measured_runs: sql<number>`count(${elapsed})::integer`.as(
          'measured_runs',
        ),
        average_ms: sql<number | null>`avg(${elapsed})::double precision`.as(
          'average_ms',
        ),
        slowest_ms: sql<number | null>`max(${elapsed})::double precision`.as(
          'slowest_ms',
        ),
      })
      .from(window)
      .groupBy(({ local_day }) => local_day),
  );
  const buckets = sql`generate_series(${bounds.from_day}::date::timestamp,(${bounds.before_day}::date - 1)::timestamp,${DAY_INTERVAL}) as bucket(local_day)`;
  return db
    .with(window, daily)
    .select({
      day: sql<string>`to_char(bucket.local_day,'YYYY-MM-DD')`,
      total: sql<number>`coalesce(${daily.total},0)`,
      by_status: sql<RunStatusCounts>`coalesce(${daily.by_status},${JSON.stringify(emptyRunCounts())}::jsonb)`,
      measured_runs: sql<number>`coalesce(${daily.measured_runs},0)`,
      average_ms: daily.average_ms,
      slowest_ms: daily.slowest_ms,
    })
    .from(buckets)
    .leftJoin(daily, sql`${daily.local_day}=bucket.local_day::date`)
    .orderBy(sql`bucket.local_day`)
    .catch(rethrowQueryFailure);
}
export type TrendDay = Awaited<ReturnType<typeof readTrendDays>>[number];
export function readTrendRankings(
  transaction: ResourceTransaction,
  input: Readonly<{ bounds: TrendBounds; includeWorkflowNames: boolean }>,
) {
  const { db, workspaceId } = transaction;
  const window = windowRuns(transaction, input.bounds);
  const totals = db.$with('totals').as(
    db
      .select({
        workflow_id: window.workflow_id,
        runs: sql<number>`count(*)::integer`.as('runs'),
        failures:
          sql<number>`count(*) filter(where ${window.status} in ('failed','timed_out','outcome_unknown'))::integer`.as(
            'failures',
          ),
      })
      .from(window)
      .groupBy(window.workflow_id),
  );
  const ranked = db.$with('ranked').as(
    db
      .select({
        workflow_id: totals.workflow_id,
        runs: totals.runs,
        failures: totals.failures,
        runs_rank:
          sql<number>`row_number() over(order by ${totals.runs} desc,${totals.workflow_id})`
            .mapWith(Number)
            .as('runs_rank'),
        failures_rank:
          sql<number>`row_number() over(order by ${totals.failures} desc,${totals.workflow_id})`
            .mapWith(Number)
            .as('failures_rank'),
      })
      .from(totals),
  );
  return db
    .with(window, totals, ranked)
    .select({
      workflow_id: ranked.workflow_id,
      runs: ranked.runs,
      failures: ranked.failures,
      runs_rank: ranked.runs_rank,
      failures_rank: ranked.failures_rank,
      workflow_name: input.includeWorkflowNames
        ? workflows.name
        : sql<string | null>`null`,
    })
    .from(ranked)
    .leftJoin(
      workflows,
      and(
        eq(workflows.workspaceId, workspaceId),
        eq(workflows.id, ranked.workflow_id),
      ),
    )
    .where(
      or(
        lte(ranked.runs_rank, USAGE_TREND_RANKED_WORKFLOWS),
        and(
          lte(ranked.failures_rank, USAGE_TREND_RANKED_WORKFLOWS),
          gt(ranked.failures, 0),
        ),
      ),
    )
    .orderBy(asc(ranked.workflow_id))
    .catch(rethrowQueryFailure);
}
export type TrendRanking = Awaited<
  ReturnType<typeof readTrendRankings>
>[number];
