import { rethrowQueryFailure } from '@pertexo/database/primitives';
import {
  nodeAttempts,
  nodeRuns,
  runEvents,
  workflowRuns,
} from '@pertexo/database/schema';
import { and, eq, isNotNull, sql } from 'drizzle-orm';
import type { ResourceTransaction } from '../../shared/access/folder-access.types.js';
import { runDetailsAvailableSql } from '../../shared/run-records/run-retention.repository.js';

export function readRunModelUsage(
  { db, workspaceId }: ResourceTransaction,
  runId: string,
) {
  return db
    .select({
      invocationKey: nodeRuns.invocationKey,
      usage: sql<unknown>`${nodeAttempts.diagnostics}->'modelUsage'`,
    })
    .from(workflowRuns)
    .innerJoin(
      nodeRuns,
      and(
        eq(nodeRuns.workspaceId, workflowRuns.workspaceId),
        eq(nodeRuns.workflowRunId, workflowRuns.id),
      ),
    )
    .innerJoin(
      nodeAttempts,
      and(
        eq(nodeAttempts.workspaceId, nodeRuns.workspaceId),
        eq(nodeAttempts.nodeRunId, nodeRuns.id),
      ),
    )
    .where(
      and(
        eq(workflowRuns.workspaceId, workspaceId),
        eq(workflowRuns.id, runId),
        runDetailsAvailableSql('workflow_runs'),
        sql`${nodeAttempts.diagnostics}->>'kind' = 'model_usage'`,
      ),
    )
    .catch(rethrowQueryFailure);
}

/** Admission records each child once, including its exact parent invocation. */
export function readAgentWork(
  { db, workspaceId }: ResourceTransaction,
  runId: string,
) {
  return db
    .select({
      invocationKey: nodeRuns.invocationKey,
      parent: sql<string>`${runEvents.payload}#>>'{agentWork,parentInvocationKey}'`,
      kind: sql<
        'tool_call' | 'model_turn'
      >`${runEvents.payload}#>>'{agentWork,work,kind}'`,
    })
    .from(workflowRuns)
    .innerJoin(
      runEvents,
      and(
        eq(runEvents.workspaceId, workflowRuns.workspaceId),
        eq(runEvents.workflowRunId, workflowRuns.id),
      ),
    )
    .innerJoin(
      nodeRuns,
      and(
        eq(nodeRuns.workspaceId, runEvents.workspaceId),
        eq(nodeRuns.workflowRunId, runEvents.workflowRunId),
        sql`${nodeRuns.invocationKey} = ${runEvents.payload}->>'invocationKey'`,
      ),
    )
    .where(
      and(
        eq(workflowRuns.workspaceId, workspaceId),
        eq(workflowRuns.id, runId),
        runDetailsAvailableSql('workflow_runs'),
        eq(runEvents.type, 'node.ready'),
        sql`${runEvents.payload}->'agentWork' is not null`,
        isNotNull(nodeRuns.startedAt),
      ),
    )
    .catch(rethrowQueryFailure);
}
