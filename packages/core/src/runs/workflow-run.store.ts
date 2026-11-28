import { invokeMcpTool } from './mcp/invoke-tool.js';
import { listMcpTools } from './mcp/list-tools.js';
import { readMcpToolStatus } from './mcp/read-tool-status.js';
import {
  ACTIVE_WORKSPACE_STATUSES,
  UNPURGED_WORKSPACE_STATUSES,
} from '@pertexo/policy';
import { lockActorArtifactReferences } from '../artifacts/references/lock-references.js';
import {
  requireRunAccess,
  requireWorkflowAccess,
  withResourceRunRead,
  withRunCommand,
} from './access.js';
import {
  readUsageTrends,
  type UsageTrendsInput,
} from './queries/usage/trends.js';
import { acquireDatabasePool } from '@pertexo/database/platform';
import type {
  DatabaseRuntime,
  DatabaseConfig,
} from '@pertexo/database/platform';
import {
  recoverWorkflowRunInTransaction,
  allocateRecoveryIdentity,
} from './recovery/recover-run.js';
import { readRecoveryEvidence } from './recovery/read-evidence.js';
import {
  WorkflowRunNotFoundError,
  WorkflowPublishedVersionConflictError,
} from './workflow-run.errors.js';
import { replayWorkflowRunInTransaction } from './commands/replay-run.js';
import { readWorkflowRunListPage } from './queries/history/read-list.js';
import type { ListWorkflowRunsDatabaseInput } from './queries/history/list.repository.js';
import {
  readWorkflowStepHealth,
  readWorkflowStepRuns,
} from './queries/history/read-steps.js';
import type {
  ReadWorkflowStepHealthInput,
  ReadWorkflowStepRunsInput,
} from './queries/history/steps.repository.js';
import {
  readWorkflowRun,
  type GetWorkflowRunInput,
} from './queries/read-run.js';
import {
  readWorkflowNodeRunInput,
  readWorkflowNodeRunDiagnostics,
  readWorkflowNodeRunOutput,
  readWorkflowRunInput,
  readWorkflowRunVariables,
} from './queries/history/read-details.js';
import type {
  ReadWorkflowNodeRunOutputInput,
  ReadWorkflowRunInputInput,
} from './queries/history/details.repository.js';
import {
  readWorkflowRunDays,
  readWorkflowRunStatistics,
} from './queries/history/read-statistics.js';
import type { WorkflowRunStatisticsDatabaseInput } from './queries/history/statistics.repository.js';
import {
  readWorkspaceUsageCapacity,
  type WorkspaceUsageCapacityInput,
} from './queries/usage/capacity.js';
import type {
  WorkflowRecoveryPreviewInput,
  RecoverPublishedWorkflowRunInput,
  StartPublishedWorkflowRunInput,
  ReplayPublishedWorkflowRunInput,
  CancelWorkflowRunInput,
} from './commands/run-commands.types.js';
import { startInTransaction } from './commands/start-run.js';
import { cancelInTransaction } from './commands/cancel-run.js';

type Tail<T extends readonly unknown[]> = T extends readonly [
  unknown,
  ...infer Rest,
]
  ? Rest
  : never;

export type WorkflowRunDatabase = ReturnType<typeof createWorkflowRunDatabase>;

export function createWorkflowRunDatabase(
  config: DatabaseConfig,
  runtime?: DatabaseRuntime,
) {
  const lease = acquireDatabasePool(config, runtime);
  const { pool } = lease;
  return Object.freeze({
    invokeMcpTool: (...args: Tail<Parameters<typeof invokeMcpTool>>) =>
      invokeMcpTool(pool, ...args),
    listMcpTools: (...args: Tail<Parameters<typeof listMcpTools>>) =>
      listMcpTools(pool, ...args),
    readMcpToolStatus: (input: Parameters<typeof readMcpToolStatus>[1]) =>
      readMcpToolStatus(pool, input),
    canRead: async (input: GetWorkflowRunInput) =>
      (await withResourceRunRead(pool, input, () => Promise.resolve(true))) ??
      false,
    recovery: async (input: WorkflowRecoveryPreviewInput) => {
      return withResourceRunRead(pool, input, async (transaction) => {
        const evidence = await readRecoveryEvidence(transaction, {
          runId: input.runId,
          mode: 'snapshot',
          prepareRecovery: input.prepareRecovery,
        });
        if (evidence.kind === 'refused') return evidence;
        const seed = evidence.prepared.seed(
          allocateRecoveryIdentity(evidence.candidate.nodeRunIds),
        );
        return seed.kind === 'refused' ? seed : evidence.prepared.preview;
      }).then((result) => {
        if (result === undefined) throw new WorkflowRunNotFoundError();
        return result;
      });
    },
    recover: async (input: RecoverPublishedWorkflowRunInput) => {
      return withRunCommand(
        pool,
        input,
        { capability: 'run:replay', statuses: ACTIVE_WORKSPACE_STATUSES },
        async (transaction) => {
          await requireRunAccess(transaction, input.sourceRunId, 'run:replay');
          return recoverWorkflowRunInTransaction(transaction, input);
        },
      );
    },
    start: async (input: StartPublishedWorkflowRunInput) => {
      const result = await withRunCommand(
        pool,
        input,
        { capability: 'run:start', statuses: ACTIVE_WORKSPACE_STATUSES },
        async (transaction) => {
          await requireWorkflowAccess(
            transaction,
            input.workflowId,
            'run:start',
          );
          await lockActorArtifactReferences(
            transaction,
            input.actorId,
            input.input,
          );
          return startInTransaction(transaction, input);
        },
      );
      if ('kind' in result)
        throw new WorkflowPublishedVersionConflictError(
          result.expectedPublishedVersionId,
          result.observedPublishedVersionId,
        );
      return result;
    },
    replay: async (input: ReplayPublishedWorkflowRunInput) => {
      return withRunCommand(
        pool,
        input,
        { capability: 'run:replay', statuses: ACTIVE_WORKSPACE_STATUSES },
        async (transaction) => {
          await requireRunAccess(transaction, input.sourceRunId, 'run:replay');
          await lockActorArtifactReferences(
            transaction,
            input.actorId,
            input.input,
          );
          return replayWorkflowRunInTransaction(transaction, input);
        },
      );
    },
    get: (input: GetWorkflowRunInput) => readWorkflowRun(pool, input),
    list: (input: ListWorkflowRunsDatabaseInput) =>
      readWorkflowRunListPage(pool, input),
    readVariables: (input: ReadWorkflowRunInputInput) =>
      readWorkflowRunVariables(pool, input),
    readInput: (input: ReadWorkflowRunInputInput) =>
      readWorkflowRunInput(pool, input),
    readNodeRunDiagnostics: (
      input: Parameters<typeof readWorkflowNodeRunDiagnostics>[1],
    ) => readWorkflowNodeRunDiagnostics(pool, input),
    readNodeRunOutput: (input: ReadWorkflowNodeRunOutputInput) =>
      readWorkflowNodeRunOutput(pool, input),
    readNodeRunInput: (input: ReadWorkflowNodeRunOutputInput) =>
      readWorkflowNodeRunInput(pool, input),
    stepHealth: (input: ReadWorkflowStepHealthInput) =>
      readWorkflowStepHealth(pool, input),
    stepRuns: (input: ReadWorkflowStepRunsInput) =>
      readWorkflowStepRuns(pool, input),
    statistics: (input: WorkflowRunStatisticsDatabaseInput) =>
      readWorkflowRunStatistics(pool, input),
    dailyCounts: (input: Parameters<typeof readWorkflowRunDays>[1]) =>
      readWorkflowRunDays(pool, input),
    usageTrends: (input: UsageTrendsInput) => readUsageTrends(pool, input),
    usageCapacity: (input: WorkspaceUsageCapacityInput) =>
      readWorkspaceUsageCapacity(pool, input),
    cancel: async (input: CancelWorkflowRunInput) => {
      return withRunCommand(
        pool,
        input,
        { capability: 'run:cancel', statuses: UNPURGED_WORKSPACE_STATUSES },
        async (transaction) => {
          await requireRunAccess(transaction, input.runId, 'run:cancel');
          return cancelInTransaction(transaction, input);
        },
      );
    },
    close: () => lease.close(),
  });
}
