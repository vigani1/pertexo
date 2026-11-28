import {
  CallableInputInvalidError,
  validateCallableValue,
} from '@pertexo/workflow-model';
import type { PoolClient } from 'pg';
import type { Role } from '@pertexo/policy';
import { claimCommand, completeCommand } from '@pertexo/database/primitives';
import { generatePersistedId } from '@pertexo/database/platform';
import { lockArtifactReferences } from '../../artifacts/references/lock-references.js';
import type { WorkflowTestOptions } from './workflow-test.types.js';
import { TEST_RUN_RETENTION_MILLIS } from '../../shared/run-records/run-retention.repository.js';
import { requireWorkflowCallTargets } from '../../shared/resources/require-workflow-call-targets.js';
import { requireConnectionBindings } from '../../shared/resources/require-connection-bindings.js';
import {
  admitTestRun,
  requireNoActiveSuite,
  requireNoActiveTest,
} from './admit.js';
import { requireTestCapability } from './access.js';
import type { WorkflowTestCommand } from './workflow-test.types.js';
import { WorkflowTestError } from './workflow-test.errors.js';
import {
  assertEffectsAcknowledged,
  sameTestSamples,
  testRunDurationMs,
} from './rules.js';
import { saveTestSnapshot } from './snapshot.repository.js';
import { loadTestSnapshot } from './load-snapshot.js';

export async function startWorkflowTest(
  client: PoolClient,
  role: Role,
  input: WorkflowTestCommand,
  options: WorkflowTestOptions,
): Promise<{ runId: string }> {
  const runId = generatePersistedId();
  const command = {
    workspaceId: input.workspaceId,
    operation: 'workflow.test.start',
    scope: `${input.actorId}:${input.workflowId}`,
    idempotencyKey: input.idempotencyKey,
  };
  const replay = await claimCommand<{ runId: string }>(client, {
    ...command,
    request: input.request,
    resourceId: runId,
  });
  if (replay !== null) return replay;
  const snapshot = await loadTestSnapshot(client, input, options);
  if (snapshot.preparation.draftRevision !== input.request.expectedRevision)
    throw new WorkflowTestError('draft_changed');
  if (
    !sameTestSamples(
      snapshot.preparation.samples,
      input.request.expectedSamples,
    )
  )
    throw new WorkflowTestError('samples_changed');
  if (snapshot.graph.callable !== undefined) {
    const issue = validateCallableValue(
      snapshot.graph.callable.input,
      input.request.input,
    );
    if (issue !== undefined) throw new CallableInputInvalidError(issue);
  }
  assertEffectsAcknowledged(input.request, snapshot.preparation.effectfulSteps);
  if (snapshot.usesConnections) requireTestCapability(role, 'connection:use');
  await requireNoActiveSuite(client, input);
  await requireNoActiveTest(client, input);
  await requireWorkflowCallTargets(client, input, snapshot.graph);
  await requireConnectionBindings(client, input, snapshot.graph);
  await lockArtifactReferences(
    client,
    input.workspaceId,
    snapshot.graph,
    input.actorId,
  );
  await lockArtifactReferences(
    client,
    input.workspaceId,
    input.request.input,
    input.actorId,
  );
  const accepted = await admitTestRun(client, {
    ...input,
    runId,
    snapshotId: runId,
    input: input.request.input,
    initialCheckpoint: snapshot.compiled.initialCheckpoint(runId),
    deadlineAt: new Date(
      snapshot.now.getTime() +
        testRunDurationMs(snapshot.graph.settings.maxRunDurationMs),
    ),
    command: {
      scope: `test:${input.actorId}:${input.workflowId}`,
      key: input.idempotencyKey,
      request: input.request,
    },
  });
  await saveTestSnapshot(client, input, {
    id: runId,
    snapshot,
    expiresAt: new Date(
      accepted.acceptedAt.getTime() + TEST_RUN_RETENTION_MILLIS,
    ),
  });
  const result = { runId };
  await completeCommand(client, command, result);
  return result;
}
