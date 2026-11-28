import { describe, expect, it } from 'vitest';

import {
  strongEtagSchema,
  workflowCompatibilityReportSchema,
  workflowCreateRequestSchema,
  workflowDraftSaveRequestSchema,
  workflowGraphSchema,
  workflowListQuerySchema,
  workflowRevisionConflictProblemSchema,
  workflowVersionsQuerySchema,
  workflowValidationIssueSchema,
  workflowValidateResponseSchema,
} from '../../src/schemas/workflows/authoring.js';
import {
  draftProposalDisclosureSchema,
  draftProposalResultSchema,
} from '../../src/schemas/workflows/assistant/proposal.js';
import { explanationDisclosureSchema } from '../../src/schemas/workflows/assistant/explanation.js';
import {
  workflowAuthoringOpenApiDocument,
  workflowSettingsRoutes,
} from '../../src/server.js';

describe('workflow-authoring public contracts', () => {
  it('accepts shared assistant disclosures and keeps run status specific to explanations', () => {
    const ready = {
      kind: 'ready',
      connectionName: 'Assistant',
      host: 'model.example.test',
      model: 'example',
      confirmation: 'confirmation',
    };
    for (const disclosure of [
      draftProposalDisclosureSchema,
      explanationDisclosureSchema,
    ]) {
      expect(disclosure.parse(ready)).toEqual(ready);
      expect(disclosure.parse({ kind: 'connection_unavailable' })).toEqual({
        kind: 'connection_unavailable',
      });
    }
    const runNotFailed = { kind: 'run_not_failed' };
    expect(explanationDisclosureSchema.parse(runNotFailed)).toEqual(
      runNotFailed,
    );
    expect(draftProposalDisclosureSchema.safeParse(runNotFailed).success).toBe(
      false,
    );
    expect(
      draftProposalResultSchema.parse({ kind: 'request_too_large' }),
    ).toEqual({
      kind: 'request_too_large',
    });
  });

  it('requires an explicit current-publication comparison and rejects malformed metadata', () => {
    const report = {
      valid: true,
      issues: [],
      compatibility: {
        compatible: true,
        fingerprint: `wf-compat:sha256:${'a'.repeat(64)}`,
        issues: [],
      },
    };
    expect(workflowValidateResponseSchema.safeParse(report).success).toBe(
      false,
    );
    expect(
      workflowValidateResponseSchema.parse({
        ...report,
        currentPublication: null,
      }).currentPublication,
    ).toBeNull();
    const currentPublication = {
      versionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      versionNumber: 1,
      matchesDraft: true,
    };
    expect(
      workflowValidateResponseSchema.parse({ ...report, currentPublication })
        .currentPublication,
    ).toEqual(currentPublication);
    for (const invalid of [
      { ...currentPublication, versionId: 'unknown' },
      { ...currentPublication, versionNumber: 0 },
      { ...currentPublication, matchesDraft: 'true' },
    ])
      expect(
        workflowValidateResponseSchema.safeParse({
          ...report,
          currentPublication: invalid,
        }).success,
      ).toBe(false);
  });
  it('keeps expression and executable issue codes representable and declares checked snapshot/unavailability metadata', () => {
    for (const code of ['invalid_expression', 'executable_invalid'])
      expect(
        workflowValidationIssueSchema.parse({
          code,
          path: '$.nodes.action.inputMappings.value',
          message: 'The expression cannot be parsed.',
        }).code,
      ).toBe(code);
    const validate =
      workflowAuthoringOpenApiDocument.paths[
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/validate'
      ].post;
    expect(validate.responses['200'].headers).toMatchObject({
      ETag: { required: true },
    });
    expect(validate.responses['503']).toEqual({
      $ref: '#/components/responses/ValidationUnavailable',
    });
    const publish =
      workflowAuthoringOpenApiDocument.paths[
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/publish'
      ].post;
    expect(publish.responses['503']).toEqual({
      $ref: '#/components/responses/PublicationUnavailable',
    });
    expect(
      workflowAuthoringOpenApiDocument.components.responses
        .PublicationUnavailable.headers['Retry-After'],
    ).toMatchObject({ required: false, schema: { const: 1 } });
    expect(
      workflowAuthoringOpenApiDocument.components.responses
        .ValidationUnavailable.headers['Retry-After'].schema.const,
    ).toBe(1);
  });
  it('defines strict authoring input and strong ETag preconditions', () => {
    expect(
      workflowListQuerySchema.parse({ limit: '5', order: 'updated_desc' }),
    ).toEqual({ limit: 5, order: 'updated_desc' });
    expect(workflowListQuerySchema.safeParse({ order: 'newest' }).success).toBe(
      false,
    );
    expect(
      workflowVersionsQuerySchema.safeParse({ order: 'updated_desc' }).success,
    ).toBe(false);
    expect(
      workflowCompatibilityReportSchema.safeParse({
        compatible: true,
        fingerprint:
          'wf-compat:sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        issues: [],
      }).success,
    ).toBe(true);
    expect(
      workflowCreateRequestSchema.safeParse({
        name: 'Inbound',
        ownerId: 'must-not-be-public-input',
      }).success,
    ).toBe(false);
    expect(strongEtagSchema.safeParse('W/"draft:weak"').success).toBe(false);
    expect(strongEtagSchema.safeParse('"draft.opaque"').success).toBe(false);
    expect(
      strongEtagSchema.safeParse(
        '"draft.AFBYOY0XvOEWP2AEVMsJCblYcXq0biQBej1xbQP46YE"',
      ).success,
    ).toBe(true);
    expect(
      workflowDraftSaveRequestSchema.safeParse({
        graph: {
          nodes: [],
          edges: [],
          settings: {},
          secret: 'must-not-be-public-input',
        },
      }).success,
    ).toBe(false);
    expect(
      workflowGraphSchema.safeParse({
        nodes: [],
        edges: [],
        settings: {},
      }).success,
    ).toBe(true);
  });

  it('supports exact version reads and rejects mixing them with pagination', () => {
    const versionId = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    expect(workflowVersionsQuerySchema.parse({ versionId })).toEqual({
      versionId,
    });
    expect(
      workflowVersionsQuerySchema.safeParse({ versionId: 'invalid' }).success,
    ).toBe(false);
    expect(
      workflowVersionsQuerySchema.safeParse({ versionId, after: 'older-page' })
        .success,
    ).toBe(false);
    expect(
      workflowAuthoringOpenApiDocument.paths[
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/versions'
      ].get.parameters.map(({ name }) => name),
    ).toContain('versionId');
  });

  it('documents Phase 2 routes, headers, and revision conflicts', () => {
    const paths = workflowAuthoringOpenApiDocument.paths;
    expect(Object.keys(paths).toSorted()).toEqual(
      [
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/duplicate',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/versions/{versionId}/restore',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/archive',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/restore',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/rename',
        '/v1/workspaces/{workspaceId}/workflows',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/draft',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/draft/attribution',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/draft/proposal',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/validate',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/publish',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/versions',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/auto-pause',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/pause',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/resume',
        '/v1/workspaces/{workspaceId}/auto-pause',
        '/v1/workspaces/{workspaceId}/assistant',
        '/v1/workspaces/{workspaceId}/runs/{runId}/explanation',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/concurrency',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/mcp',
        '/v1/workspaces/{workspaceId}/mcp',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/error-workflow/targets',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/error-workflow',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/publication-review',
        '/v1/workspaces/{workspaceId}/publication-requests/{requestId}',
        '/v1/workspaces/{workspaceId}/publication-requests/{requestId}/decision',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/comments',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/comments/people',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/comments/{threadId}',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/comments/{threadId}/replies',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/comments/{threadId}/comments/{commentId}',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/comments/{threadId}/status',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/presence',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/presence/{tabId}',
        '/v1/workspaces/{workspaceId}/promotions/settings',
        '/v1/workspaces/{workspaceId}/promotions/candidates',
        '/v1/workspaces/{workspaceId}/promotions/history',
        '/v1/workspaces/{workspaceId}/promotions/preview',
        '/v1/workspaces/{workspaceId}/promotions/apply',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/input-cases',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/input-cases/{caseId}',
        '/v1/workspaces/{workspaceId}/workflow-tags',
        '/v1/workspaces/{workspaceId}/workflow-tags/cleanup/detach',
        '/v1/workspaces/{workspaceId}/workflow-tags/{tagId}/rename',
        '/v1/workspaces/{workspaceId}/workflow-tags/{tagId}/delete',
        '/v1/workspaces/{workspaceId}/workflow-tags/{tagId}/workflows',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/tags',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/favorite',
        '/v1/workspaces/{workspaceId}/workflow-folders',
        '/v1/workspaces/{workspaceId}/workflow-folders/{folderId}/rename',
        '/v1/workspaces/{workspaceId}/workflow-folders/{folderId}/move',
        '/v1/workspaces/{workspaceId}/resource-sharing-principals',
        '/v1/workspaces/{workspaceId}/workflow-folders/{folderId}/sharing',
        '/v1/workspaces/{workspaceId}/workflow-folders/review-move',
        '/v1/workspaces/{workspaceId}/workflow-folders/{folderId}/delete',
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/folder',
        '/v1/workspaces/{workspaceId}/workflows/organization/bulk',
      ].toSorted(),
    );
    const mcp =
      paths['/v1/workspaces/{workspaceId}/workflows/{workflowId}/mcp'];
    for (const route of [
      workflowSettingsRoutes.mcp,
      workflowSettingsRoutes.updateMcp,
    ]) {
      expect(route.path).toBe(
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/mcp',
      );
      expect(mcp[route.method].operationId).toBe(route.operationId);
    }
    expect(
      paths[
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/draft'
      ].put.parameters.map(({ name }) => name),
    ).toContain('If-Match');
    expect(
      paths[
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/publish'
      ].post.parameters.map(({ name }) => name),
    ).toEqual(expect.arrayContaining(['If-Match', 'Idempotency-Key']));
    expect(
      paths['/v1/workspaces/{workspaceId}/workflows/{workflowId}/draft'].put
        .responses['428'],
    ).toEqual({ $ref: '#/components/responses/PreconditionRequired' });
    expect(
      workflowAuthoringOpenApiDocument.components.responses.PreconditionFailed
        .headers,
    ).toHaveProperty('ETag.required', true);
    expect(
      paths['/v1/workspaces/{workspaceId}/workflows'].post.responses['201']
        .headers,
    ).toHaveProperty('ETag');
    expect(
      paths['/v1/workspaces/{workspaceId}/workflows'].get.parameters.map(
        ({ name }) => name,
      ),
    ).toContain('order');
    expect(
      workflowAuthoringOpenApiDocument.components.schemas.WorkflowDraftResponse,
    ).toBeDefined();

    const conflict = {
      type: 'urn:pertexo:problem:workflow.revision_conflict',
      title: 'Draft changed',
      status: 412,
      code: 'workflow.revision_conflict',
      requestId: 'request-42',
      currentRevision: 2,
      currentEtag: '"draft.AFBYOY0XvOEWP2AEVMsJCblYcXq0biQBej1xbQP46YE"',
    };
    expect(workflowRevisionConflictProblemSchema.parse(conflict)).toMatchObject(
      {
        status: 412,
        currentRevision: 2,
      },
    );
    expect(
      workflowRevisionConflictProblemSchema.parse({
        ...conflict,
        detail: 'Reload the draft.',
        unexpected: true,
      }),
    ).not.toHaveProperty('unexpected');
    for (const operation of [
      paths['/v1/workspaces/{workspaceId}/workflows'].post,
      paths['/v1/workspaces/{workspaceId}/workflows/{workflowId}/draft'].put,
      paths['/v1/workspaces/{workspaceId}/workflows/{workflowId}/validate']
        .post,
      paths['/v1/workspaces/{workspaceId}/workflows/{workflowId}/publish'].post,
    ])
      expect(operation.parameters.map(({ name }) => name)).toContain(
        'x-csrf-token',
      );
  });

  it('rejects hostile recursive graphs without overflowing the stack', () => {
    let graph: Record<string, unknown> = {
      nodes: [],
      edges: [],
      settings: {},
    };
    for (let index = 0; index < 500; index += 1)
      graph = {
        nodes: [
          {
            id: `node-${String(index)}`,
            definition: { key: 'for-each', version: 1 },
            position: { x: 0, y: 0 },
            configVersion: 1,
            config: {},
            inputMappings: {},
            connectionRefs: {},
            structured: {
              kind: 'for_each',
              maxIterations: 1,
              maxConcurrency: 1,
              body: { ...graph, inputPorts: [], outputPorts: [] },
            },
          },
        ],
        edges: [],
        settings: {},
      };
    expect(() => workflowGraphSchema.safeParse(graph)).not.toThrow(RangeError);
    expect(workflowGraphSchema.safeParse(graph).success).toBe(false);
  });
});
