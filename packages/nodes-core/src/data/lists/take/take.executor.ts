import { inlineCoreExecutor } from '../../../catalog/inline-registration.js';
import { inlineTake } from './take-kernel.js';
import type {
  NodeExecutionInvocation,
  NodeExecutorRegistration,
} from '@pertexo/node-sdk/server';
import { CORE_TAKE_DEFINITION } from './take.definition.js';
import type { CoreTakeConfig, CoreTakeInput } from './take.schemas.js';
import { takeItems } from './semantics.js';
const coreTakeExecutor: NodeExecutorRegistration = Object.freeze({
  executor: CORE_TAKE_DEFINITION,
  execute: (invocation: NodeExecutionInvocation<unknown, unknown>) =>
    Promise.resolve(
      takeItems(
        invocation.config as CoreTakeConfig,
        invocation.input as CoreTakeInput,
        invocation.signal,
      ),
    ),
});

export const coreTakeInlineExecutor = inlineCoreExecutor(coreTakeExecutor, {
  executeInline: inlineTake,
});
