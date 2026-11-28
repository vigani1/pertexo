import {
  DATA_RETENTION_DAYS,
  ianaTimeZoneSchema,
} from '@pertexo/workflow-model';
import { storedTimestampSchema } from '../shared/stored-timestamp.js';
import { responseSchema } from '../shared/response-schema.js';
import { z } from 'zod';
import { workflowNameSchema } from '../workflows/authoring.js';

const RUN_STATISTICS_BOUNDS = Object.freeze({
  activeRunLimitMaximum: 10000,
  queuedRunLimitMaximum: 100000,
});

/** Fixed statistics windows; every one lies well inside run retention. */
export const workflowRunStatisticsWindowSchema = z.enum([
  '1h',
  '6h',
  '24h',
  '7d',
]);
const workflowRunStatisticsBreakdownSchema = z.enum(['workflow']);
/** Workflows returned by a per-workflow breakdown, busiest first. */
export const WORKFLOW_RUN_STATISTICS_WORKFLOW_LIMIT = 50;
export const workflowRunStatisticsQuerySchema = z
  .object({
    window: workflowRunStatisticsWindowSchema.optional(),
    breakdown: workflowRunStatisticsBreakdownSchema.optional(),
  })
  .strict();
const workflowRunCountSchema = z.number().int().nonnegative();
const workflowRunStatisticsTimestampSchema = storedTimestampSchema;
/** Exact PostgreSQL bigint bytes; never rounded through a JSON number. */
const capacityBytesSchema = z.string().regex(/^(?:0|[1-9][0-9]{0,18})$/u);
const capacityCountSchema = z
  .number()
  .int()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER);
/** ADR057: operational capacity is separate from retained run activity. */
export const usageCapacityResponseSchema = responseSchema(
  z
    .object({
      asOf: workflowRunStatisticsTimestampSchema,
      execution: z
        .object({
          activeRuns: capacityCountSchema,
          reservedActiveSlots: capacityCountSchema,
          activeCapacityConsumed: capacityCountSchema,
          queuedRuns: capacityCountSchema,
          policy: z
            .object({
              state: z.enum([
                'active',
                'suspended',
                'not_yet_effective',
                'expired',
                'unavailable',
              ]),
              version: z.number().int().positive().nullable(),
              activeRunLimit: z
                .number()
                .int()
                .min(1)
                .max(RUN_STATISTICS_BOUNDS.activeRunLimitMaximum)
                .nullable(),
              queuedRunLimit: z
                .number()
                .int()
                .min(1)
                .max(RUN_STATISTICS_BOUNDS.queuedRunLimitMaximum)
                .nullable(),
            })
            .strict(),
        })
        .strict(),
      artifacts: z
        .object({
          chargedBytes: capacityBytesSchema,
          byteLimit: capacityBytesSchema,
          chargedCount: capacityCountSchema,
          artifactCountLimit: capacityCountSchema,
          source: z.enum(['stored', 'default']),
        })
        .strict(),
    })
    .strict(),
);
export type UsageCapacityResponse = z.infer<typeof usageCapacityResponseSchema>;
/** One exact count per run status. */
const workflowRunStatusCountsSchema = z
  .object({
    queued: workflowRunCountSchema,
    running: workflowRunCountSchema,
    waiting: workflowRunCountSchema,
    succeeded: workflowRunCountSchema,
    failed: workflowRunCountSchema,
    canceled: workflowRunCountSchema,
    timed_out: workflowRunCountSchema,
    outcome_unknown: workflowRunCountSchema,
  })
  .strict();
/** Runs that are not finished yet, whenever they were created. */
const workflowRunCurrentCountsSchema = workflowRunStatusCountsSchema
  .pick({ queued: true, running: true, waiting: true })
  .strict();
const workflowRunWorkflowStatisticsSchema = z
  .object({
    workflowId: z.uuid(),
    workflowName: workflowNameSchema.nullable().optional(),
    total: workflowRunCountSchema,
    byStatus: workflowRunStatusCountsSchema,
  })
  .strict();
export const workflowRunStatisticsResponseSchema = responseSchema(
  z
    .object({
      asOf: workflowRunStatisticsTimestampSchema,
      current: workflowRunCurrentCountsSchema,
      window: z
        .object({
          duration: workflowRunStatisticsWindowSchema,
          createdAtFrom: workflowRunStatisticsTimestampSchema,
          createdAtBefore: workflowRunStatisticsTimestampSchema,
          total: workflowRunCountSchema,
          skippedTriggerEvents: workflowRunCountSchema.optional(),
          coordinatedTriggerEvents: workflowRunCountSchema.optional(),
          byStatus: workflowRunStatusCountsSchema,
        })
        .strict(),
      workflows: z
        .object({
          items: z
            .array(workflowRunWorkflowStatisticsSchema)
            .max(WORKFLOW_RUN_STATISTICS_WORKFLOW_LIMIT),
          truncated: z.boolean(),
        })
        .strict()
        .nullable(),
    })
    .strict(),
);
export type WorkflowRunStatisticsWindow = z.output<
  typeof workflowRunStatisticsWindowSchema
>;
export type WorkflowRunStatisticsQuery = z.output<
  typeof workflowRunStatisticsQuerySchema
>;
export type WorkflowRunStatisticsResponse = z.output<
  typeof workflowRunStatisticsResponseSchema
>;

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1_000;
export const localRunDaySchema = z.iso
  .date()
  .refine((day) => day >= '0001-01-01');
// PostgreSQL can interpret a short alias as a fixed offset, unlike Intl.
export const runDaysTimeZoneSchema = ianaTimeZoneSchema
  .refine((zone) => zone.toUpperCase() === 'UTC' || zone.includes('/'), {
    message: 'Use UTC or a full IANA time zone name such as America/Chicago.',
  })
  .meta({ ...ianaTimeZoneSchema.meta() });

export function runDayRangeFits(from: string, before: string, days: number) {
  return (
    from < before &&
    Date.parse(before) - Date.parse(from) <= days * MILLISECONDS_PER_DAY
  );
}

export const workflowRunDaysQuerySchema = z
  .object({
    from: localRunDaySchema,
    before: localRunDaySchema,
    timeZone: runDaysTimeZoneSchema,
    workflowId: z.uuid().optional(),
  })
  .strict()
  .refine(
    ({ from, before }) =>
      runDayRangeFits(from, before, DATA_RETENTION_DAYS.runSummaries),
    {
      path: ['before'],
      message: `Choose a date range of 1 to ${String(DATA_RETENTION_DAYS.runSummaries)} days.`,
    },
  );

const workflowRunDaySchema = z
  .object({
    day: localRunDaySchema,
    runs: z.number().int().positive(),
    failed: z.number().int().nonnegative(),
    finished: z.number().int().nonnegative(),
  })
  .strict();

export const workflowRunDaysResponseSchema = responseSchema(
  z
    .object({
      items: z
        .array(workflowRunDaySchema)
        .max(DATA_RETENTION_DAYS.runSummaries),
    })
    .strict(),
);

export type WorkflowRunDaysQuery = z.infer<typeof workflowRunDaysQuerySchema>;

export const aiStepUsageSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('model'),
    tokens: z.int().nonnegative().nullable(),
  }),
  z.strictObject({
    kind: z.literal('agent'),
    tokens: z.int().nonnegative().nullable(),
    toolCalls: z.int().nonnegative(),
  }),
]);
export type AiStepUsage = z.output<typeof aiStepUsageSchema>;
