import type { RunTimelineRow } from '../timeline/runs';
import { describeRunFailureReason } from './run-failure-reason';
import type {
  WorkflowGraphContract,
  WorkflowRunFailedStep,
  WorkflowRunResponse,
} from '@pertexo/contracts';
import { describeStep, type DescribeStep } from '@/features/catalog/public';
import { shortStepError } from '../step-inspection/step-error-summary';

const FAILED_STEP_STATUSES: ReadonlySet<string> = new Set([
  'failed',
  'timed_out',
  'outcome_unknown',
]);

export type RunFailure = Readonly<{ step?: string; reason?: string }>;

/**
 * Where and why a run went wrong, as far as its reads say: the last step
 * that failed, by its name (never its ID, so only when the version's graph
 * is known) and its error in a few words.
 */
export function describeRunFailure(
  snapshot: WorkflowRunResponse,
  graph: WorkflowGraphContract | undefined,
  describe: DescribeStep = describeStep,
): RunFailure {
  const failing = snapshot.nodes
    .filter((node) => FAILED_STEP_STATUSES.has(node.status))
    .at(-1);
  const runReason = describeRunFailureReason(snapshot.run.failureReasonCode);
  if (runReason !== undefined) return { reason: runReason };
  if (failing === undefined) return {};
  const node = graph?.nodes.find(
    (candidate) => candidate.id === failing.nodeId,
  );
  const step = failureStepName(node?.label?.trim(), node?.definition, describe);
  const reason = failureReason(failing.safeErrorCode, failing.status);
  return {
    ...(step === undefined ? {} : { step }),
    ...(reason === undefined ? {} : { reason }),
  };
}

/** The same, from the step a run list names for an unsuccessful run. */
export function describeListedFailure(
  failedStep: WorkflowRunFailedStep | null | undefined,
  runFailureCode?: string | null,
  describe: DescribeStep = describeStep,
): RunFailure {
  const runReason = describeRunFailureReason(runFailureCode);
  if (runReason !== undefined) return { reason: runReason };
  if (failedStep === null || failedStep === undefined) return {};
  const step = failureStepName(
    failedStep.label?.trim(),
    failedStep.definitionKey,
    describe,
  );
  const reason =
    failedStep.safeErrorCode === null
      ? undefined
      : shortStepError(failedStep.safeErrorCode);
  return {
    ...(step === undefined ? {} : { step }),
    ...(reason === undefined ? {} : { reason }),
  };
}

function failureStepName(
  label: string | undefined,
  definition: Parameters<DescribeStep>[0] | null | undefined,
  describe: DescribeStep,
): string | undefined {
  if (label !== undefined && label !== '') return label;
  if (definition === null || definition === undefined) return undefined;
  return describe(definition).name;
}

function failureReason(
  code: string | null,
  status: string,
): string | undefined {
  if (code !== null) return shortStepError(code);
  return status === 'timed_out' ? 'timed out' : undefined;
}

/** The step whose error explains a failed run, for the run story. */
export function runFailureStep(
  status: string,
  rows: readonly RunTimelineRow[],
): (RunTimelineRow & { safeErrorCode: string }) | undefined {
  if (status !== 'failed' && status !== 'timed_out') return undefined;
  const explained = rows.filter(
    (row): row is RunTimelineRow & { safeErrorCode: string } =>
      row.safeErrorCode !== undefined,
  );
  const failed = explained.filter(
    (row) => row.status === 'failed' || row.status === 'timed_out',
  );
  return failed.at(-1) ?? explained.at(-1);
}
