import type { WorkflowTriggerHealth } from './trigger-reconciliation.types.js';
import { and, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import {
  workflows,
  workflowTriggers,
  triggerPolls,
  webhookTriggerEndpoints as endpoints,
} from '@pertexo/database/schema';
import { rethrowQueryFailure } from '@pertexo/database/primitives';
import type { WebhookAuthentication } from '@pertexo/contracts';
import type { PoolClient } from 'pg';
import { workflowActivationAfterReconciliation } from '@pertexo/workflow-model';

/** A subquery for the workflow's published version, to compare a trigger row against. */
export function publishedVersionOf(
  client: PoolClient,
  workspaceId: string,
  workflowId: string,
) {
  return drizzle(client)
    .select({ id: workflows.publishedVersionId })
    .from(workflows)
    .where(
      and(eq(workflows.workspaceId, workspaceId), eq(workflows.id, workflowId)),
    );
}

export async function refreshWorkflowActivation(
  client: PoolClient,
  workspaceId: string,
  workflowId: string,
  { failed = false }: Readonly<{ failed?: boolean | undefined }> = {},
): Promise<void> {
  const db = drizzle(client);
  const authority = await db
    .select({
      lifecycleStatus: workflows.lifecycleStatus,
      publishedVersionId: workflows.publishedVersionId,
    })
    .from(workflows)
    .where(
      and(eq(workflows.workspaceId, workspaceId), eq(workflows.id, workflowId)),
    )
    .for('update')
    .catch(rethrowQueryFailure);
  const workflow = authority[0];
  if (workflow === undefined) return;
  const triggers = await db
    .select({ status: workflowTriggers.status })
    .from(workflowTriggers)
    .where(
      and(
        eq(workflowTriggers.workspaceId, workspaceId),
        eq(workflowTriggers.workflowId, workflowId),
        eq(
          workflowTriggers.workflowVersionId,
          sql`${workflow.publishedVersionId}`,
        ),
      ),
    )
    .catch(rethrowQueryFailure);
  const activation = workflowActivationAfterReconciliation({
    lifecycleStatus: workflow.lifecycleStatus,
    hasPublishedVersion: workflow.publishedVersionId !== null,
    triggerStatuses: triggers.map(({ status }) => status),
    failed,
  });
  await db
    .update(workflows)
    .set({ activationStatus: activation, updatedAt: sql`clock_timestamp()` })
    .where(
      and(eq(workflows.workspaceId, workspaceId), eq(workflows.id, workflowId)),
    )
    .catch(rethrowQueryFailure);
}

export async function readHealth(
  client: PoolClient,
  workspaceId: string,
  workflowId: string,
): Promise<readonly WorkflowTriggerHealth[]> {
  const db = drizzle(client);
  const published = publishedVersionOf(client, workspaceId, workflowId);
  const rows = await db
    .select({
      id: workflowTriggers.id,
      workflowId: workflowTriggers.workflowId,
      workflowVersionId: workflowTriggers.workflowVersionId,
      nodeId: workflowTriggers.nodeId,
      kind: workflowTriggers.kind,
      status: workflowTriggers.status,
      healthStatus: workflowTriggers.healthStatus,
      lastErrorCode: workflowTriggers.lastErrorCode,
      reconciledAt: workflowTriggers.reconciledAt,
      baselineEstablished: sql<boolean>`${triggerPolls.seenKeys} is not null`,
      nextPollAt: triggerPolls.nextPollAt,
      paused: sql<boolean>`${workflows.triggerPauseState} = 'paused'`,
      authentication: endpoints.authentication,
      addressRevision: sql<
        string | null
      >`to_char(${endpoints.updatedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      endpointReady: sql<boolean>`(${endpoints.id} is not null and ${endpoints.status}='active')`,
    })
    .from(workflowTriggers)
    .innerJoin(
      workflows,
      and(
        eq(workflows.workspaceId, workflowTriggers.workspaceId),
        eq(workflows.id, workflowTriggers.workflowId),
      ),
    )
    .leftJoin(
      triggerPolls,
      and(
        eq(triggerPolls.workspaceId, workflowTriggers.workspaceId),
        eq(triggerPolls.triggerId, workflowTriggers.id),
      ),
    )
    .leftJoin(
      endpoints,
      and(
        eq(endpoints.workspaceId, workflowTriggers.workspaceId),
        eq(endpoints.workflowId, workflowTriggers.workflowId),
        eq(endpoints.nodeId, workflowTriggers.nodeId),
        eq(workflowTriggers.kind, 'webhook'),
      ),
    )
    .where(
      and(
        eq(workflowTriggers.workspaceId, workspaceId),
        eq(workflowTriggers.workflowId, workflowId),
        eq(workflowTriggers.workflowVersionId, published),
      ),
    )
    .orderBy(workflowTriggers.nodeId)
    .catch(rethrowQueryFailure);
  return Object.freeze(
    rows.map(
      ({
        authentication,
        kind,
        baselineEstablished,
        nextPollAt,
        paused,
        endpointReady,
        addressRevision,
        ...row
      }) => {
        if (kind === 'polling')
          return Object.freeze({
            ...row,
            kind,
            baselineEstablished,
            nextPollAt,
            paused,
          });
        return Object.freeze({
          ...row,
          kind,
          endpointReady,
          ...(kind === 'webhook'
            ? {
                ...(addressRevision === null ? {} : { addressRevision }),
                authentication:
                  authentication ??
                  ({
                    mode: 'signed',
                    allowedOrigins: [],
                  } satisfies WebhookAuthentication),
              }
            : {}),
        });
      },
    ),
  );
}
