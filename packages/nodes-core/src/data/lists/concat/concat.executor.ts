import { inlineCoreExecutor } from '../../../catalog/inline-registration.js';
import { inlineConcat } from './concat-kernel.js';
import type {
  NodeExecutionInvocation,
  NodeExecutorRegistration,
} from '@pertexo/node-sdk/server';
import { CORE_CONCAT_DEFINITION } from './concat.definition.js';
import type { CoreConcatConfig, CoreConcatInput } from './concat.schemas.js';
import { concatenateItems } from './semantics.js';
const coreConcatExecutor: NodeExecutorRegistration = Object.freeze({
  executor: CORE_CONCAT_DEFINITION,
  execute: (invocation: NodeExecutionInvocation<unknown, unknown>) =>
    Promise.resolve(
      concatenateItems(
        invocation.config as CoreConcatConfig,
        invocation.input as CoreConcatInput,
        invocation.signal,
      ),
    ),
});

export const coreConcatInlineExecutor = inlineCoreExecutor(coreConcatExecutor, {
  executeInline: inlineConcat,
});
