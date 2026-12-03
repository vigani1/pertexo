import type {
  NodeExecutionInvocation,
  NodeExecutorRegistration,
} from '@pertexo/node-sdk/server';
import { inlineCoreExecutor } from '../../catalog/inline-registration.js';
import { CORE_CONDITION_DEFINITION } from './condition.definition.js';
import { executeCondition, inlineCondition } from './condition-kernel.js';

const coreConditionExecutor: NodeExecutorRegistration = Object.freeze({
  executor: CORE_CONDITION_DEFINITION,
  execute: (invocation: NodeExecutionInvocation<unknown, unknown>) =>
    Promise.resolve(executeCondition(invocation.input)),
});

export const coreConditionInlineExecutor = inlineCoreExecutor(
  coreConditionExecutor,
  {
    executeInline: inlineCondition,
  },
);
