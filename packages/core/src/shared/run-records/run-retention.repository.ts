import { sql, type SQL } from 'drizzle-orm';
import { alias as tableAlias } from 'drizzle-orm/pg-core';
import { workflowRuns } from '@pertexo/database/schema';
import { DATA_RETENTION_DAYS } from '@pertexo/workflow-model';
import { DAY_INTERVAL } from '../sql-intervals.repository.js';
const TEST_TRIGGER_TYPE = 'test';
const TEST_DAYS = DATA_RETENTION_DAYS.testRuns;
const DETAILS_DAYS = DATA_RETENTION_DAYS.runDetails;
const SUMMARY_DAYS = DATA_RETENTION_DAYS.runSummaries;
export const TEST_RUN_RETENTION_MILLIS = TEST_DAYS * 24 * 60 * 60 * 1000;
export const RUN_DETAILS_RETENTION_SQL =
  sql`${DETAILS_DAYS}*${DAY_INTERVAL}`.inlineParams();
export const RUN_SUMMARY_RETENTION_SQL =
  sql`${SUMMARY_DAYS}*${DAY_INTERVAL}`.inlineParams();
const TEST_RETENTION_SQL = sql`${TEST_DAYS}*${DAY_INTERVAL}`.inlineParams();
type RunAlias = 'run' | 'workflow_runs';
type Clock = 'statement_timestamp()' | 'clock_timestamp()';
type RetentionKind = 'details' | 'summary';
function column(
  alias: RunAlias | undefined,
  key: 'triggerType' | 'createdAt' | 'completedAt',
): SQL {
  if (alias === undefined)
    return sql`${sql.identifier(workflowRuns[key].name)}`;
  return sql`${tableAlias(workflowRuns, alias)[key]}`;
}
export function isTestRun(triggerType: string | undefined): boolean {
  return triggerType === TEST_TRIGGER_TYPE;
}
export function testRunSql(alias?: RunAlias): SQL {
  return sql`${column(alias, 'triggerType')}=${TEST_TRIGGER_TYPE}`.inlineParams();
}
export function ordinaryRunSql(alias?: RunAlias): SQL {
  return sql`${column(alias, 'triggerType')}<>${TEST_TRIGGER_TYPE}`.inlineParams();
}
export function retainedTestRunSql(
  alias?: RunAlias,
  clock: Clock = 'statement_timestamp()',
): SQL {
  const now =
    clock === 'statement_timestamp()'
      ? sql`statement_timestamp()`
      : sql`clock_timestamp()`;
  return sql`(${ordinaryRunSql(alias)} or ${column(alias, 'createdAt')}>${now}-${TEST_RETENTION_SQL})`;
}
export function runDetailsAvailableSql(alias: RunAlias) {
  const run = tableAlias(workflowRuns, alias);
  return sql`(${run.detailsPurgedAt} is null and (${run.completedAt} is null or ${run.completedAt}>statement_timestamp()-${RUN_DETAILS_RETENTION_SQL}) and ${retainedTestRunSql(alias)})`;
}
export function runRetentionIntervalSql(
  alias?: RunAlias,
  kind: RetentionKind = 'details',
): SQL {
  const ordinary =
    kind === 'details' ? RUN_DETAILS_RETENTION_SQL : RUN_SUMMARY_RETENTION_SQL;
  return sql`case when ${testRunSql(alias)} then ${TEST_RETENTION_SQL} else ${ordinary} end`;
}
export function expiredRunSql(
  alias: RunAlias,
  kind: RetentionKind = 'details',
): SQL {
  const created = column(alias, 'createdAt'),
    completed = column(alias, 'completedAt');
  return sql`${completed} is not null and (case when ${testRunSql(alias)} then ${created} else ${completed} end)<=clock_timestamp()-${runRetentionIntervalSql(alias, kind)}`;
}
export function runInputRetentionSql(triggerType: string): SQL {
  return isTestRun(triggerType)
    ? TEST_RETENTION_SQL
    : RUN_DETAILS_RETENTION_SQL;
}
