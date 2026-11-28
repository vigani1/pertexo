import {
  DATA_RETENTION_DAYS,
  ianaTimeZoneSchema,
} from '@pertexo/workflow-model';
import { z } from 'zod';
import { responseSchema } from '../shared/response-schema.js';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1_000;
const localDay = z.iso.date().refine((day) => day >= '0001-01-01');

export const workflowRunDaysQuerySchema = z
  .object({
    from: localDay,
    before: localDay,
    timeZone: ianaTimeZoneSchema,
    workflowId: z.uuid().optional(),
  })
  .strict()
  .refine(
    ({ from, before }) =>
      from < before &&
      Date.parse(before) - Date.parse(from) <=
        DATA_RETENTION_DAYS.runSummaries * MILLISECONDS_PER_DAY,
    {
      path: ['before'],
      message: `Choose a date range of 1 to ${String(DATA_RETENTION_DAYS.runSummaries)} days.`,
    },
  );

const workflowRunDaySchema = z
  .object({
    day: localDay,
    runs: z.number().int().positive(),
    failed: z.number().int().nonnegative(),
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
export type WorkflowRunDay = z.infer<typeof workflowRunDaySchema>;
