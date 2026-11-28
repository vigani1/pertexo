import { describe, expect, it } from 'vitest';

import {
  workflowRunCancelRequestSchema,
  workflowNodeRunSummarySchema,
  workflowRunListQuerySchema,
  workflowRunReplayRequestSchema,
  workflowRunListResponseSchema,
  workflowRunStartRequestSchema,
} from '../../src/schemas/execution/runs.js';
import {
  workflowRunStatisticsQuerySchema,
  workflowRunStatisticsResponseSchema,
  WORKFLOW_RUN_STATISTICS_WORKFLOW_LIMIT,
} from '../../src/schemas/execution/run-statistics.js';
import { workflowRecoveryRequestSchema } from '../../src/schemas/execution/recovery.js';
import { workflowRunsOpenApiDocument } from '../../src/server.js';

describe('workflow-run public contracts', () => {
  it('accepts explicit public commands without exposing engine state', () => {
    expect(
      workflowRunStartRequestSchema.safeParse({
        input: { customerId: 'customer-42' },
        deadlineAt: '2026-08-21T18:00:00.000Z',
      }).success,
    ).toBe(true);
    expect(
      workflowRunStartRequestSchema.safeParse({
        input: {},
        initialCheckpoint: { revision: 0 },
      }).success,
    ).toBe(false);
    expect(
      workflowRunCancelRequestSchema.safeParse({ reason: 'operator request' })
        .success,
    ).toBe(true);
    expect(
      workflowRunCancelRequestSchema.safeParse({ reason: 'x'.repeat(501) })
        .success,
    ).toBe(false);
    expect(
      workflowRunReplayRequestSchema.safeParse({
        workflowVersionId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        input: null,
      }).success,
    ).toBe(true);
    expect(
      workflowRunReplayRequestSchema.safeParse({
        workflowVersionId: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      }).success,
    ).toBe(false);
  });

  it('documents acceptance, cancellation, replay, reads and SSE independently', () => {
    expect(Object.keys(workflowRunsOpenApiDocument.paths)).toEqual([
      '/v1/workspaces/{workspaceId}/pending-tasks/audience/inspect',
      '/v1/workspaces/{workspaceId}/pending-tasks/{taskId}/submit',
      '/v1/workspaces/{workspaceId}/pending-tasks',
      '/v1/workspaces/{workspaceId}/pending-tasks/audience',
      '/v1/workspaces/{workspaceId}/pending-tasks/{taskId}',
      '/v1/workspaces/{workspaceId}/pending-tasks/{taskId}/decide',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/form/events',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/form',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/form/submit',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/form/access',
      '/v1/forms/{publicId}',
      '/v1/forms/{publicId}/submit',
      '/v1/forms/{publicId}/uploads',
      '/v1/forms/{publicId}/uploads/{uploadId}/finalize',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/form/uploads',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/form/uploads/{uploadId}/finalize',
      '/v1/workspaces/{workspaceId}/pending-tasks/{taskId}/uploads',
      '/v1/workspaces/{workspaceId}/pending-tasks/{taskId}/uploads/{uploadId}/finalize',
      '/v1/workspaces/{workspaceId}/runs/{runId}/variables',
      '/v1/workspaces/{workspaceId}/usage-trends',
      '/v1/workspaces/{workspaceId}/usage-capacity',
      '/v1/workspaces/{workspaceId}/runs',
      '/v1/workspaces/{workspaceId}/run-statistics',
      '/v1/workspaces/{workspaceId}/run-days',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/runs',
      '/v1/workspaces/{workspaceId}/runs/{runId}',
      '/v1/workspaces/{workspaceId}/runs/{runId}/input',
      '/v1/workspaces/{workspaceId}/runs/{runId}/node-runs/{nodeRunId}/output',
      '/v1/workspaces/{workspaceId}/runs/{runId}/node-runs/{nodeRunId}/diagnostics',
      '/v1/workspaces/{workspaceId}/runs/{runId}/node-runs/{nodeRunId}/input',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/step-health',
      '/v1/workspaces/{workspaceId}/workflows/{workflowId}/steps/{nodeId}/runs',
      '/v1/workspaces/{workspaceId}/runs/{runId}/events',
      '/v1/workspaces/{workspaceId}/runs/{runId}/cancel',
      '/v1/workspaces/{workspaceId}/runs/{runId}/recovery',
      '/v1/workspaces/{workspaceId}/runs/{runId}/recover',
      '/v1/workspaces/{workspaceId}/runs/{runId}/replay',
    ]);
    const start =
      workflowRunsOpenApiDocument.paths[
        '/v1/workspaces/{workspaceId}/workflows/{workflowId}/runs'
      ].post;
    expect(start.responses['202']).toBeDefined();
    expect(start.parameters.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['Idempotency-Key', 'x-csrf-token']),
    );
    const stream =
      workflowRunsOpenApiDocument.paths[
        '/v1/workspaces/{workspaceId}/runs/{runId}/events'
      ].get;
    expect(stream.parameters.map(({ name }) => name)).toContain(
      'last-event-id',
    );
    expect(stream.responses['200'].content).toHaveProperty('text/event-stream');
    expect(workflowRunsOpenApiDocument.components.schemas).not.toHaveProperty(
      'WorkflowCheckpoint',
    );
  });

  it('bounds run-history filters and enforces an inclusive/exclusive date range', () => {
    const parsed = workflowRunListQuerySchema.parse({
      limit: '100',
      status: 'succeeded',
      createdAtFrom: '2026-08-20T00:00:00.000Z',
      createdAtBefore: '2026-08-21T00:00:00.000Z',
    });
    expect(parsed.limit).toBe(100);
    expect(parsed.createdAtFrom).toBe('2026-08-20T00:00:00.000000Z');
    expect(
      workflowRunListQuerySchema.parse({ workflowNamePrefix: '  Ops  ' }),
    ).toEqual({ workflowNamePrefix: 'Ops' });
    expect(workflowRunListQuerySchema.safeParse({ limit: 101 }).success).toBe(
      false,
    );
    expect(
      workflowRunListQuerySchema.safeParse({
        createdAtFrom: '2026-08-21T00:00:00.000Z',
        createdAtBefore: '2026-08-21T00:00:00.000Z',
      }).success,
    ).toBe(false);
    expect(
      workflowRunListQuerySchema.safeParse({ status: 'not-a-status' }).success,
    ).toBe(false);
    expect(
      workflowRunListQuerySchema.parse({
        createdAtFrom: '2026-08-21T00:00:00.000100Z',
        createdAtBefore: '2026-08-21T00:00:00.000900Z',
      }),
    ).toEqual({
      createdAtFrom: '2026-08-21T00:00:00.000100Z',
      createdAtBefore: '2026-08-21T00:00:00.000900Z',
    });
    expect(
      workflowRunListQuerySchema.safeParse({
        createdAtFrom: '2026-08-21T00:00:00.0000001Z',
      }).success,
    ).toBe(false);
  });

  it('exposes current workflow names on read projections', () => {
    const summary = {
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      workspaceId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      workflowId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      workflowVersionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      workflowName: null,
      status: 'succeeded',
      triggerType: 'manual',
      createdAt: '2026-09-15T10:00:00.000Z',
      updatedAt: '2026-09-15T10:00:00.000Z',
      startedAt: null,
      completedAt: null,
      deadlineAt: null,
      cancelRequestedAt: null,
    };
    expect(
      workflowRunListResponseSchema.parse({
        items: [summary],
        nextCursor: null,
      }).items[0]?.workflowName,
    ).toBeNull();
  });

  it('accepts only fixed statistics windows and the workflow breakdown', () => {
    expect(workflowRunStatisticsQuerySchema.parse({})).toEqual({});
    expect(
      workflowRunStatisticsQuerySchema.parse({
        window: '7d',
        breakdown: 'workflow',
      }),
    ).toEqual({ window: '7d', breakdown: 'workflow' });
    for (const query of [
      { window: '30d' },
      { window: '2h' },
      { breakdown: 'status' },
      { createdAtFrom: '2026-09-25T00:00:00.000Z' },
    ])
      expect(workflowRunStatisticsQuerySchema.safeParse(query).success).toBe(
        false,
      );
    const statistics =
      workflowRunsOpenApiDocument.paths[
        '/v1/workspaces/{workspaceId}/run-statistics'
      ].get;
    expect(statistics.parameters.map(({ name }) => name)).toEqual([
      'workspaceId',
      'window',
      'breakdown',
    ]);
    expect(workflowRunsOpenApiDocument.components.schemas).toHaveProperty(
      'WorkflowRunStatisticsResponse',
    );
  });

  it('describes one exact, bounded statistics snapshot', () => {
    const counts = {
      queued: 1,
      running: 2,
      waiting: 0,
      succeeded: 40,
      failed: 3,
      canceled: 0,
      timed_out: 1,
      outcome_unknown: 0,
    };
    const response = {
      asOf: '2026-09-25T12:00:00.123456Z',
      current: { queued: 1, running: 2, waiting: 3 },
      window: {
        duration: '24h',
        createdAtFrom: '2026-09-24T12:00:00.123456Z',
        createdAtBefore: '2026-09-25T12:00:00.123456Z',
        total: 47,
        byStatus: counts,
      },
      workflows: {
        items: [
          {
            workflowId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            workflowName: 'Daily intake',
            total: 47,
            byStatus: counts,
          },
        ],
        truncated: false,
      },
    };
    expect(workflowRunStatisticsResponseSchema.parse(response)).toEqual(
      response,
    );
    expect(
      workflowRunStatisticsResponseSchema.parse({
        ...response,
        workflows: null,
      }).workflows,
    ).toBeNull();
    expect(
      workflowRunStatisticsResponseSchema.parse({
        ...response,
        current: { ...response.current, failed: 1 },
      }),
    ).toEqual(response);
    const invalid = [
      { ...response, asOf: '2026-09-25T12:00:00Z' },
      {
        ...response,
        window: { ...response.window, byStatus: { ...counts, failed: -1 } },
      },
      {
        ...response,
        workflows: {
          truncated: true,
          items: Array.from(
            { length: WORKFLOW_RUN_STATISTICS_WORKFLOW_LIMIT + 1 },
            () => response.workflows.items[0],
          ),
        },
      },
    ];
    for (const value of invalid)
      expect(workflowRunStatisticsResponseSchema.safeParse(value).success).toBe(
        false,
      );
  });
});

describe('failed-step recovery transport', () => {
  const id = '11111111-1111-4111-8111-111111111111';
  it('accepts only exact source identities and a literal acknowledgement, never changed input or internal seed state', () => {
    const body = { workflowVersionId: id, nodeRunId: id };
    expect(workflowRecoveryRequestSchema.safeParse(body).success).toBe(true);
    expect(
      workflowRecoveryRequestSchema.safeParse({
        ...body,
        acknowledgePossibleEffects: true,
      }).success,
    ).toBe(true);
    for (const field of [
      { input: {} },
      { initialCheckpoint: {} },
      { reusedCount: 2 },
      { acknowledgePossibleEffects: false },
    ])
      expect(
        workflowRecoveryRequestSchema.safeParse({ ...body, ...field }).success,
      ).toBe(false);
  });
  it('represents owned output provenance with no fabricated attempt or timestamps', () => {
    expect(
      workflowNodeRunSummarySchema.parse({
        id,
        nodeId: 'manual',
        invocationKey: 'manual:0',
        status: 'succeeded',
        currentAttemptNumber: 0,
        startedAt: null,
        completedAt: null,
        resumeAt: null,
        safeErrorCode: null,
        reused: {
          sourceRunId: id,
          sourceNodeRunId: id,
          sourceCompletedAt: '2026-10-13T00:00:00Z',
        },
      }),
    ).toMatchObject({
      currentAttemptNumber: 0,
      startedAt: null,
      completedAt: null,
      reused: { sourceRunId: id },
    });
  });
});

it('requires both exact run-value filter fields and preserves empty text', () => {
  expect(
    workflowRunListQuerySchema.parse({
      runValueKey: 'empty',
      runValue: '',
      status: 'failed',
      limit: 10,
    }),
  ).toEqual({
    runValueKey: 'empty',
    runValue: '',
    status: 'failed',
    limit: 10,
  });
  for (const input of [
    { runValueKey: 'orderId' },
    { runValue: 'a' },
    { runValueKey: '-bad', runValue: 'a' },
    { runValueKey: 'orderId', runValue: 'x'.repeat(256) },
  ])
    expect(workflowRunListQuerySchema.safeParse(input).success).toBe(false);
});
