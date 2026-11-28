import { pollingTriggerHealthSchema } from '../triggers/polling.js';
import { NODE_IDENTITY_KEY_MAX_CHARACTERS } from '@pertexo/node-sdk';
import { responseSchema } from '../shared/response-schema.js';
import { RESOURCE_NAME_MAX_LENGTH } from '@pertexo/workflow-model';
import { personReferenceSchema } from '../identity/people.js';
import { workflowListQuerySchema, workflowPageSchema } from './read-queries.js';
export {
  workflowDraftQuerySchema,
  workflowListQuerySchema,
  workflowVersionsQuerySchema,
} from './read-queries.js';
import { workflowGraphDigestSchema } from './graph-digest.js';
import { workflowListSummarySchema } from './list-summary.js';

export { LIST_SUMMARY_BOUNDS } from './list-summary.js';
import { storageTextSchema } from '@pertexo/workflow-model';
import { workflowExecutableChecksumSchema } from '@pertexo/workflow-model';

import { z } from 'zod';
import { workflowTemplateOriginSchema } from '@pertexo/workflow-model';
export type { WorkflowTemplateOrigin } from '@pertexo/workflow-model';

import { workflowOrganizationFolderFilterSchema } from './organization-folders.js';
import {
  workflowOrganizationNameQuerySchema,
  workflowOrganizationSchema,
  workflowOrganizationViewSchema,
} from './organization.js';
import {
  WORKFLOW_VALIDATION_MAX_ISSUES,
  workflowActivationStatusSchema,
  type WorkflowGraph,
  workflowGraphSchema,
  workflowLifecycleStatusSchema,
} from '@pertexo/workflow-model';

import {
  apiProblemIssueSchema,
  createApiProblemSchema,
} from '../../errors/api-problem.js';

const AUTHORING_BOUNDS = Object.freeze({
  issuesItems: 1000,
});
/** Opaque, quoted strong HTTP entity tag. Its internal value is not a client contract. */
export const strongEtagSchema = z
  .string()
  .regex(/^"draft\.[A-Za-z0-9_-]{43}"$/u);
export const workflowIdentifierSchema = z.uuid();
export const workflowLifecycleRevisionSchema = z
  .number()
  .int()
  .positive()
  .max(Number.MAX_SAFE_INTEGER);
/** ADR 041: advances once per effective rename, independent of lifecycle and drafts. */
export const workflowNameRevisionSchema = z
  .number()
  .int()
  .positive()
  .max(Number.MAX_SAFE_INTEGER);
export const workflowIdParamSchema = z
  .object({ workspaceId: z.uuid(), workflowId: workflowIdentifierSchema })
  .strict();
export const workflowVersionRestoreParamsSchema = z
  .object({
    workspaceId: z.uuid(),
    workflowId: workflowIdentifierSchema,
    versionId: workflowIdentifierSchema,
  })
  .strict();
export const workflowVersionRestoreRequestSchema = z.object({}).strict();
export const workflowNameSchema = storageTextSchema
  .trim()
  .min(1)
  .max(RESOURCE_NAME_MAX_LENGTH);

const positiveVersionSchema = z.number().int().positive();
export { workflowGraphSchema };
// Browser-safe graph bounds, shared with the structural schema and admission.
export type WorkflowGraphContract = WorkflowGraph;

export const workflowCreateRequestSchema = z
  .object({
    name: workflowNameSchema,
    folderId: z
      .uuid()
      .overwrite((value) => value.toLowerCase())
      .nullable()
      .optional(),
  })
  .strict();

const workflowDuplicateSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('draft') }).strict(),
  z
    .object({ kind: z.literal('version'), versionId: workflowIdentifierSchema })
    .strict(),
]);
export const workflowDuplicateRequestSchema = z
  .object({ name: workflowNameSchema, source: workflowDuplicateSourceSchema })
  .strict();
export const workflowDuplicateResponseSchema = responseSchema(
  z.object({ workflowId: workflowIdentifierSchema }).strict(),
);
export type WorkflowDuplicateRequest = z.output<
  typeof workflowDuplicateRequestSchema
>;
export type WorkflowDuplicateResponse = z.output<
  typeof workflowDuplicateResponseSchema
>;

export { workflowActivationStatusSchema, workflowLifecycleStatusSchema };
const workflowCompatibilityIssueSchema = z
  .object({
    code: z.literal('unknown_definition'),
    definitionKey: z.string().min(1).max(NODE_IDENTITY_KEY_MAX_CHARACTERS),
    version: positiveVersionSchema,
  })
  .strict();
export const workflowCompatibilityReportSchema = responseSchema(
  z
    .object({
      compatible: z.boolean(),
      fingerprint: z.string().regex(/^wf-compat:sha256:[0-9a-f]{64}$/u),
      issues: z
        .array(workflowCompatibilityIssueSchema)
        .max(AUTHORING_BOUNDS.issuesItems),
    })
    .strict(),
);
/** Includes server authoring findings such as invalid_expression; executable issues remain supported. */
export const workflowValidationIssueSchema = apiProblemIssueSchema;
export const workflowValidateResponseSchema = responseSchema(
  z
    .object({
      valid: z.boolean(),
      issues: z
        .array(workflowValidationIssueSchema)
        .max(WORKFLOW_VALIDATION_MAX_ISSUES),
      compatibility: workflowCompatibilityReportSchema,
      currentPublication: z
        .object({
          versionId: z.uuid(),
          versionNumber: positiveVersionSchema,
          matchesDraft: z.boolean(),
        })
        .strict()
        .nullable(),
    })
    .strict(),
);

export const workflowSummarySchema = z
  .object({
    id: z.uuid(),
    workspaceId: z.uuid(),
    name: workflowNameSchema,
    nameRevision: workflowNameRevisionSchema,
    lifecycleStatus: workflowLifecycleStatusSchema,
    lifecycleRevision: workflowLifecycleRevisionSchema,
    activationStatus: workflowActivationStatusSchema,
    triggerPauseState: z.literal('paused').optional(),
    webhookSetupRequired: z.boolean(),
    pollingTriggers: z.array(pollingTriggerHealthSchema).optional(),
    resourceAccess: z
      .object({ canEdit: z.boolean(), canPublish: z.boolean() })
      .strict()
      .optional(),
    listSummary: workflowListSummarySchema.optional(),
    publishedVersionId: z.uuid().nullable(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .apply(responseSchema);
export const workflowSummaryResponseSchema = z
  .object({ workflow: workflowSummarySchema })
  .apply(responseSchema);
export type WorkflowSummaryResponse = z.output<
  typeof workflowSummaryResponseSchema
>;

/** Requested projections must distinguish unavailable readers from absent origin. */
export const workflowTemplateOriginProjectionQuerySchema = z
  .object({ include: z.literal('templateOrigin') })
  .strict();
export const workflowTemplateOriginProjectionResponseSchema = z
  .object({
    workflow: workflowSummarySchema,
    templateOrigin: workflowTemplateOriginSchema.nullable(),
  })
  .apply(responseSchema);
export type WorkflowTemplateOriginProjectionResponse = z.output<
  typeof workflowTemplateOriginProjectionResponseSchema
>;

export const workflowLifecycleRequestSchema = z
  .object({
    expectedLifecycleRevision: workflowLifecycleRevisionSchema,
  })
  .strict();
export const workflowLifecycleResponseSchema = z
  .object({ workflow: workflowSummarySchema, replayed: z.boolean() })
  .apply(responseSchema);

export const workflowRenameRequestSchema = z
  .object({
    name: workflowNameSchema,
    expectedNameRevision: workflowNameRevisionSchema,
  })
  .strict();
export const workflowRenameResponseSchema = responseSchema(
  z.object({ workflow: workflowSummarySchema, replayed: z.boolean() }).strict(),
);

export const workflowDraftResponseSchema = z
  .object({
    workflowId: workflowIdentifierSchema,
    revision: z.number().int().positive(),
    graph: workflowGraphSchema,
    graphDigest: workflowGraphDigestSchema.optional(),
    compatibility: workflowCompatibilityReportSchema,
    updatedAt: z.iso.datetime(),
  })
  .apply(responseSchema);
export const workflowDraftAttributionResponseSchema = responseSchema(
  workflowDraftResponseSchema
    .pick({ revision: true, updatedAt: true })
    .extend({
      updatedBy: personReferenceSchema.nullable(),
    })
    .strict(),
);
export type WorkflowDraftAttributionResponse = z.output<
  typeof workflowDraftAttributionResponseSchema
>;

export const workflowVersionRestoreResponseSchema = responseSchema(
  workflowDraftResponseSchema.extend({
    recoveryCopyId: z.uuid().nullable(),
  }),
);
export const workflowDraftSaveRequestSchema = z
  .object({ graph: workflowGraphSchema })
  .strict();

export const workflowVersionResponseSchema = responseSchema(
  z
    .object({
      id: z.uuid(),
      workflowId: z.uuid(),
      versionNumber: z.number().int().positive(),
      graph: workflowGraphSchema,
      graphDigest: workflowGraphDigestSchema.optional(),
      checksum: workflowExecutableChecksumSchema,
      publishedAt: z.iso.datetime(),
      publishedBy: personReferenceSchema.nullable().optional(),
    })
    .strict(),
);
export const workflowPublishResponseSchema = z
  .object({
    version: workflowVersionResponseSchema,
    reused: z.boolean(),
  })
  .apply(responseSchema);
export const workflowVersionsResponseSchema = workflowPageSchema(
  workflowVersionResponseSchema,
);
export const workflowVersionReviewPageSchema = workflowPageSchema(
  workflowVersionResponseSchema.required({ graphDigest: true }),
);
export const workflowVersionHistoryPageSchema = workflowPageSchema(
  workflowVersionResponseSchema.required({
    graphDigest: true,
    publishedBy: true,
  }),
);
export const workflowListResponseSchema = workflowPageSchema(
  workflowSummarySchema,
);
export const workflowCreateResponseSchema = z
  .object({
    workflow: workflowSummarySchema,
    draft: workflowDraftResponseSchema,
  })
  .apply(responseSchema);

/** ADR064 additive path; unchanged default schemas/cursors remain separate. */
export const workflowOrganizationListQuerySchema = workflowListQuerySchema
  .extend({
    query: workflowOrganizationNameQuerySchema.optional(),
    view: workflowOrganizationViewSchema.optional(),
    tagId: z
      .uuid()
      .overwrite((id) => id.toLowerCase())
      .optional(),
    folderId: workflowOrganizationFolderFilterSchema.optional(),
    favoritesOnly: z.literal('true').optional(),
    include: z
      .enum(['organization', 'listSummary', 'organization,listSummary'])
      .optional(),
  })
  .superRefine((value, context) => {
    if (
      value.pinsWorkflowId !== undefined &&
      [
        value.query,
        value.view,
        value.tagId,
        value.folderId,
        value.favoritesOnly,
        value.include?.includes('organization') ? value.include : undefined,
      ].some((item) => item !== undefined)
    )
      context.addIssue({
        code: 'custom',
        path: ['pinsWorkflowId'],
        message:
          'Pin discovery uses its own paged list; organization filters cannot be combined.',
      });
  })
  .overwrite(({ query, ...rest }) =>
    query === '' || query === undefined ? rest : { ...rest, query },
  );
export const workflowOrganizationProjectionQuerySchema = z
  .object({
    include: z.enum(['organization', 'templateOrigin,organization']),
  })
  .strict();
export const workflowGetQuerySchema = z
  .object({
    include: z
      .enum(['templateOrigin', 'organization', 'templateOrigin,organization'])
      .optional(),
  })
  .strict();
export const workflowOrganizationProjectionResponseSchema = z
  .object({
    workflow: workflowSummarySchema,
    organization: workflowOrganizationSchema,
  })
  .apply(responseSchema);
export const workflowCombinedOrganizationProjectionResponseSchema = z
  .object({
    workflow: workflowSummarySchema,
    templateOrigin: workflowTemplateOriginSchema.nullable(),
    organization: workflowOrganizationSchema,
  })
  .apply(responseSchema);
export const workflowOrganizationListResponseSchema = workflowPageSchema(
  workflowOrganizationProjectionResponseSchema,
);
export type WorkflowOrganizationProjectionResponse = z.output<
  typeof workflowOrganizationProjectionResponseSchema
>;

export const workflowRevisionConflictProblemSchema = createApiProblemSchema({
  status: z.literal(412),
  code: z.literal('workflow.revision_conflict'),
  currentRevision: z.number().int().positive(),
  currentEtag: strongEtagSchema,
});

export const workflowLifecycleConflictProblemSchema = createApiProblemSchema({
  status: z.literal(409),
  code: z.literal('workflow.lifecycle_conflict'),
  currentLifecycleRevision: workflowLifecycleRevisionSchema,
});
export const workflowNameConflictProblemSchema = createApiProblemSchema({
  status: z.literal(409),
  code: z.literal('workflow.name_conflict'),
  currentNameRevision: workflowNameRevisionSchema,
});
export type WorkflowLifecycleResponse = z.output<
  typeof workflowLifecycleResponseSchema
>;
export type WorkflowRenameResponse = z.output<
  typeof workflowRenameResponseSchema
>;
export type WorkflowNameConflictProblem = z.output<
  typeof workflowNameConflictProblemSchema
>;
export type WorkflowLifecycleConflictProblem = z.output<
  typeof workflowLifecycleConflictProblemSchema
>;

export type WorkflowSummary = z.output<typeof workflowSummarySchema>;
export type WorkflowListQuery = z.output<typeof workflowListQuerySchema>;
export type WorkflowListResponse = z.output<typeof workflowListResponseSchema>;
export type WorkflowCreateResponse = z.output<
  typeof workflowCreateResponseSchema
>;
export type WorkflowDraftResponse = z.output<
  typeof workflowDraftResponseSchema
>;
export type WorkflowPublishResponse = z.output<
  typeof workflowPublishResponseSchema
>;
export type WorkflowValidateResponse = z.output<
  typeof workflowValidateResponseSchema
>;
export type WorkflowVersionResponse = z.output<
  typeof workflowVersionResponseSchema
>;
export type WorkflowVersionsResponse = z.output<
  typeof workflowVersionsResponseSchema
>;
export type WorkflowRevisionConflictProblem = z.output<
  typeof workflowRevisionConflictProblemSchema
>;
