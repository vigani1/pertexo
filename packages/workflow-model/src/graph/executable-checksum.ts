import { z } from 'zod';

export const workflowExecutableChecksumSchema = z
  .string()
  .regex(/^wf:sha256:v2:[a-f0-9]{64}$/u);
