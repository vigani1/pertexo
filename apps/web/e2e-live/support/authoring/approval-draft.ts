import { expect, type Page } from '@playwright/test';
import { workflowDraftResponseSchema } from '@pertexo/contracts';
import {
  approvalConfigSchema,
  type ApprovalConfig,
} from '@pertexo/workflow-model';
import { readCsrfToken } from '../../../test/support/browser/csrf';
import { createWorkflowNodeFixture } from '../../../test/support/fixtures/graph';
import { readEditorDraft } from './single-step';

export async function seedApprovalDraft(
  page: Page,
  workflowPath: string,
  viewerId: string,
) {
  const draftPath = `${workflowPath}/draft`;
  const draft = await page.request.get(draftPath);
  expect(draft.status()).toBe(200);
  const graph = {
    settings: { maxRunDurationMs: 60_000 },
    nodes: [
      createWorkflowNodeFixture({
        id: 'manual',
        definition: { key: 'core.manual', version: 1 },
        position: { x: 0, y: 0 },
      }),
      {
        ...createWorkflowNodeFixture({
          id: 'approval',
          definition: { key: 'core.approval', version: 1 },
          position: { x: 260, y: 0 },
        }),
        config: approvalConfigSchema.parse({
          title: 'Initial request title',
          instructions: 'Confirm the request is ready.',
          audience: { roles: [], memberIds: [viewerId] },
        }),
        inputMappings: {
          details: {
            kind: 'node_output',
            nodeId: 'manual',
            path: '$.review',
          },
        },
      },
      createWorkflowNodeFixture({
        id: 'approved',
        definition: { key: 'core.terminate', version: 1 },
        position: { x: 520, y: 0 },
      }),
      createWorkflowNodeFixture({
        id: 'rejected',
        definition: { key: 'core.terminate', version: 1 },
        position: { x: 520, y: 0 },
      }),
    ],
    edges: [
      {
        id: 'entry',
        source: { nodeId: 'manual', port: 'out' },
        target: { nodeId: 'approval', port: 'in' },
      },
      ...['approved', 'rejected'].map((port) => ({
        id: port,
        source: { nodeId: 'approval', port },
        target: { nodeId: port, port: 'in' },
      })),
    ],
  };
  const saved = await page.request.put(draftPath, {
    headers: {
      'If-Match': draft.headers().etag ?? '',
      'x-csrf-token': await readCsrfToken(page),
    },
    data: { graph },
  });
  expect(saved.status(), await saved.text()).toBe(200);
}

export async function saveApprovalEdit<Key extends keyof ApprovalConfig>(
  page: Page,
  workflowPath: string,
  { key, value }: { key: Key; value: ApprovalConfig[Key] },
  edit: () => Promise<void>,
) {
  const [response] = await Promise.all([
    page.waitForResponse(async (response) => {
      if (
        response.request().method() !== 'PUT' ||
        new URL(response.url()).pathname !== `${workflowPath}/draft` ||
        !response.ok()
      )
        return false;
      const draft = workflowDraftResponseSchema.parse(await response.json());
      return (
        draft.graph.nodes.find((node) => node.id === 'approval')?.config[
          key
        ] === value
      );
    }),
    edit(),
  ]);
  expect(response.status()).toBe(200);
  const savedDraft = await readEditorDraft(page, workflowPath);
  expect(
    savedDraft.graph.nodes.find((node) => node.id === 'approval')?.config[key],
  ).toBe(value);
}
