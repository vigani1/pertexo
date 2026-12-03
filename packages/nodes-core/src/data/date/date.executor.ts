import { inlineCoreExecutor } from '../../catalog/inline-registration.js';
import { inlineDate } from './date-kernel.js';
import type {
  NodeExecutionInvocation,
  NodeExecutorRegistration,
} from '@pertexo/node-sdk/server';
import { CORE_DATE_DEFINITION } from './date.definition.js';
import type { CoreDateConfig, CoreDateInput } from './date.schemas.js';
import { transformDateValue } from './semantics.js';
const coreDateExecutor: NodeExecutorRegistration = Object.freeze({
  executor: CORE_DATE_DEFINITION,
  execute: (invocation: NodeExecutionInvocation<unknown, unknown>) =>
    Promise.resolve(
      transformDateValue(
        invocation.config as CoreDateConfig,
        invocation.input as CoreDateInput,
      ),
    ),
});

export const coreDateInlineExecutor = inlineCoreExecutor(coreDateExecutor, {
  executeInline: inlineDate,
});
