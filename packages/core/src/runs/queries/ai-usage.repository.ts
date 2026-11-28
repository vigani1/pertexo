import { rethrowQueryFailure } from '@pertexo/database/primitives';
import {
  nodeAttempts,
  nodeRuns,
  runEvents,
  workflowRuns,
} from '@pertexo/database/schema';
import { and, eq, exists, isNotNull, sql } from 'drizzle-orm';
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
  const kind = sql<
    'tool_call' | 'model_turn'
  >`${runEvents.payload}#>>'{agentWork,work,kind}'`;
  const dispatched = exists(
    db
      .select({ id: nodeAttempts.id })
      .from(nodeAttempts)
      .where(
        and(
          eq(nodeAttempts.workspaceId, nodeRuns.workspaceId),
          eq(nodeAttempts.nodeRunId, nodeRuns.id),
          isNotNull(nodeAttempts.dispatchMarkedAt),
        ),
      ),
  );
  return db
    .select({
      invocationKey: nodeRuns.invocationKey,
      parent: sql<string>`${runEvents.payload}#>>'{agentWork,parentInvocationKey}'`,
      kind,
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
        // The worker claims a lease before preparing inputs. Only dispatch
        // records tool execution, and retries still belong to the same child.
        sql`case when ${kind} = 'tool_call' then ${dispatched} else ${isNotNull(nodeRuns.startedAt)} end`,
      ),
    )
    .catch(rethrowQueryFailure);
}
