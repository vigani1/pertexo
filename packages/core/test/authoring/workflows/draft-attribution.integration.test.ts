import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  actorId,
  authoring,
  emptyGraph,
  otherActorId,
  otherWorkspaceId,
  queryAsOwner,
  saveCurrentDraft,
  workspaceId,
} from '../../support/workflow-authoring.js';
import { builder, closeWorld, hidden, openWorld } from './access/world.js';

beforeAll(openWorld);
afterAll(closeWorld);

it('uses the latest draft writer and the version-history membership rule', async () => {
  const { workflowId } = await authoring.createWorkflow({
    actorId,
    workspaceId,
    name: 'Draft attribution',
    idempotencyKey: randomUUID(),
    emptyGraph,
  });
  await saveCurrentDraft(authoring, {
    workspaceId,
    workflowId,
    actorId: builder,
    expectedRevision: 1,
    graphJson: emptyGraph,
  });

  const read = { workspaceId, workflowId, actorId };
  await expect(authoring.getDraftAttribution(read)).resolves.toMatchObject({
    revision: 2,
    updatedBy: { id: builder, displayName: 'builder' },
  });
  await expect(
    authoring.getDraftAttribution({ ...read, actorId: builder }),
  ).resolves.toMatchObject({
    revision: 2,
    updatedBy: null,
  });
  await expect(
    authoring.getDraftAttribution({ ...read, workspaceId: otherWorkspaceId }),
  ).rejects.toMatchObject({ name: 'WorkflowNotFoundError' });
  await expect(
    authoring.getDraftAttribution({
      ...read,
      workspaceId: otherWorkspaceId,
      actorId: otherActorId,
    }),
  ).resolves.toBeNull();
  await expect(
    authoring.getDraftAttribution({
      ...read,
      workflowId: hidden.id,
      actorId: builder,
    }),
  ).resolves.toBeNull();
  await queryAsOwner(
    "update app.workspace_memberships set status='removed' where workspace_id=$1 and user_id=$2",
    [workspaceId, builder],
    workspaceId,
  );
  await expect(authoring.getDraftAttribution(read)).resolves.toMatchObject({
    revision: 2,
    updatedBy: null,
  });
});
