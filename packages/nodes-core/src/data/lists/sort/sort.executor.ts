import { inlineCoreExecutor } from '../../../catalog/inline-registration.js';
import { inlineSort } from './sort-kernel.js';
import type {
  NodeExecutionInvocation,
  NodeExecutorRegistration,
} from '@pertexo/node-sdk/server';
import { CORE_SORT_DEFINITION } from './sort.definition.js';
import type { CoreSortConfig, CoreSortInput } from './sort.schemas.js';
import { sortItems } from './semantics.js';
const coreSortExecutor: NodeExecutorRegistration = Object.freeze({
  executor: CORE_SORT_DEFINITION,
  execute: (invocation: NodeExecutionInvocation<unknown, unknown>) =>
    Promise.resolve(
      sortItems(
        invocation.config as CoreSortConfig,
        invocation.input as CoreSortInput,
        invocation.signal,
      ),
    ),
});

export const coreSortInlineExecutor = inlineCoreExecutor(coreSortExecutor, {
  executeInline: inlineSort,
});
