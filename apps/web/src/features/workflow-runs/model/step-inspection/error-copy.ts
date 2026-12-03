import { AGENT_STEP_ERRORS } from './agent-error-copy';
import { MODEL_STEP_ERRORS } from './model-error-copy';
import { formatCount } from '@/lib/format/count';
import { formatTimeSpan } from '@/lib/format/time';
import {
  ARTIFACT_INPUT_MAX_BYTES,
  CODE_LIMITS,
  DATA_TABLE_LIMITS,
  formatByteSize,
  STORED_EXECUTION_VALUE_LIMITS,
} from '@pertexo/node-sdk';
import { SUMMARY_RESULT_FAILURE } from '@pertexo/nodes-core';
import {
  EMAIL_SEND_NOTIFICATION_LIMITS,
  SLACK_REJECTIONS,
} from '@pertexo/integrations';
import {
  HTTP_RESPONSE_FAILURES,
  PROVIDER_RETRY_FAILURE,
} from '@pertexo/integrations';

// A step's `safeErrorCode` as a sentence (what happened) and advice (what to
// do). The code itself stays visible in mono beside the sentence, so support
// can still find it; prose never shows a bare code.

import { connectionRevoked, OAUTH2_STEP_ERRORS } from './oauth2-error-copy';

export const CODE_INTERRUPTED_COPY = {
  sentence: 'The Code step was interrupted before its result was saved.',
  advice:
    'Rerun the workflow when it is safe to repeat its steps. You do not need to fix or republish the code.',
  summary: 'the Code step was interrupted',
};

type StepErrorFix = 'reconnect' | 'review-connection';

export type StepErrorCopy = Readonly<{
  sentence: string;
  advice: string;
  fix?: StepErrorFix;
}>;

const expressionFailed: StepErrorCopy = {
  sentence: 'An expression in this step failed, so the step didn’t run.',
  advice:
    'Check the expression in Build against the data it reads, publish, then replay the run.',
};

const expressionLimit: StepErrorCopy = {
  sentence: 'An expression in this step exceeded a limit.',
  advice:
    'Review the specific limit in the step’s error. Simplify the expression or reduce the data it reads or returns, publish, then replay the run.',
};

const providerUnavailable: StepErrorCopy = {
  sentence:
    'The service this step calls was unavailable, so the step didn’t finish.',
  advice:
    'Pertexo retries on its own while attempts remain. If it keeps failing, replay the run once the service is back.',
};

const providerRateLimited: StepErrorCopy = {
  sentence: 'The service this step calls asked Pertexo to slow down.',
  advice:
    'Pertexo waits and retries. If this keeps happening, spread runs out or raise the service’s limit.',
};

const credentialsRejected: StepErrorCopy = {
  sentence: 'The service rejected the credentials of this step’s connection.',
  advice: 'Test the connection in Connections, fix it, then replay the run.',
  fix: 'review-connection',
};

const outcomeUnknown: StepErrorCopy = {
  sentence:
    'Pertexo lost contact while this step was running, so it can’t tell whether it finished.',
  advice:
    'Check the service this step talks to before replaying, so the action isn’t repeated.',
};

const knownCodes: Readonly<Record<string, StepErrorCopy>> = {
  ...HTTP_RESPONSE_FAILURES,
  ...AGENT_STEP_ERRORS,
  [SUMMARY_RESULT_FAILURE.code]: SUMMARY_RESULT_FAILURE,
  ...Object.fromEntries(
    Object.values(SLACK_REJECTIONS).map((policy) => [policy.code, policy]),
  ),
  [PROVIDER_RETRY_FAILURE.code]: PROVIDER_RETRY_FAILURE,
  'execution.table_unavailable': {
    sentence: 'Data table storage was temporarily unavailable.',
    advice:
      'Pertexo retries using the same write receipt, so an accepted write is not repeated.',
  },
  'execution.table_not_found': {
    sentence: 'The workspace data table is unavailable.',
    advice:
      'Choose an existing table in this step\u2019s setup, then publish and start again.',
  },
  'execution.table_invalid_values': {
    sentence: 'The row values or query do not match the table schema.',
    advice: `Check required columns, cell types and filter values. Rows fit up to ${formatByteSize(DATA_TABLE_LIMITS.rowBytes)}.`,
  },
  'execution.table_quota_exceeded': {
    sentence: 'The table\u2019s row or workspace storage limit was reached.',
    advice:
      'Remove unneeded rows, split the data or ask an admin to raise the table limits.',
  },
  'execution.table_key_conflict': {
    sentence: 'Another row already uses this unique key.',
    advice:
      'Use Upsert by key to update an existing row, or choose a different key.',
  },
  'execution.table_conflict': {
    sentence: 'The retried table command changed.',
    advice: 'Check the current table and mappings before starting a new run.',
  },
  'execution.table_result_too_large': {
    sentence: 'Too much table data matched this query.',
    advice:
      'Narrow the filters or lower the row limit to fit the execution value bounds.',
  },
  'execution.table_unsafe_filter': {
    sentence: 'This table write needs a filter.',
    advice: `Choose at least one filter. At most ${formatCount(DATA_TABLE_LIMITS.batchRows, 'row')} can be changed in one step.`,
  },
  'execution.table_attempt_expired': {
    sentence: 'This table attempt is no longer current.',
    advice: 'Check the run\u2019s cancellation, deadline or workspace status.',
  },

  'pending_task.expired': {
    sentence: 'This task expired before anyone answered it.',
    advice:
      'Check who can answer it and how long it waits. Replay to open a new task; a failure route can handle expiry.',
  },
  'pending_task.capacity_exceeded': {
    sentence: 'This workspace has reached its pending-task allowance.',
    advice:
      'Finish or cancel other pending tasks, then replay this run. The queued-run allowance also bounds pending tasks.',
  },
  'execution.file_input': {
    sentence: 'This step could not read the file.',
    advice: `Correct the file or reference, then start a new run. Files fit up to ${formatByteSize(ARTIFACT_INPUT_MAX_BYTES)}; split larger files into smaller files for separate runs.`,
  },
  'email.too_many_attachments': {
    sentence: 'This email had more files attached than it can carry.',
    advice: `Attach at most ${formatCount(EMAIL_SEND_NOTIFICATION_LIMITS.maxAttachments, 'file')}, or split them across several emails, then start a new run.`,
  },
  'email.attachments_too_large': {
    sentence: 'The attached files were too large to send together.',
    advice: `Keep the files within ${formatByteSize(EMAIL_SEND_NOTIFICATION_LIMITS.maxAttachmentBytes)} in total, or split them across several emails, then start a new run.`,
  },
  call_target_unavailable: {
    sentence: 'The child workflow could not accept this Call.',
    advice: 'Check that the child is active, then replay the parent.',
  },
  call_target_capacity_exceeded: {
    sentence:
      'The child workflow’s concurrency or ordering policy refused this Call.',
    advice:
      'Wait for the child workflow’s other runs to finish, then replay the parent.',
  },
  call_target_not_callable: {
    sentence: 'The pinned child version has no callable contract.',
    advice:
      'Choose a published callable version in Build, then publish and replay the parent.',
  },
  call_input_invalid: {
    sentence: 'The mapped input does not match the child’s contract.',
    advice:
      'Review this Call’s input mappings and the pinned child contract, then publish and replay.',
  },
  call_input_too_large: {
    sentence: 'The mapped input exceeds the Call’s inline value limit.',
    advice: `Reduce the mapped input to fit ${formatByteSize(STORED_EXECUTION_VALUE_LIMITS.inlineBytes)} including its storage wrapper, then publish and replay.`,
  },
  call_input_artifact_unsupported: {
    sentence: 'This Call cannot pass a file into another run.',
    advice:
      'Map bounded inline JSON matching the child’s contract, then publish and replay.',
  },
  call_deadline_expired: {
    sentence:
      'The Call reached its recorded deadline before the child started.',
    advice: 'Review the parent and child deadlines before replaying.',
  },
  call_parent_closed: {
    sentence: 'The parent ended before this Call could start.',
    advice: 'Review the parent’s history before replaying.',
  },
  'provider.unavailable': providerUnavailable,
  'connection.provider_unavailable': providerUnavailable,
  'provider.rate_limited': providerRateLimited,
  'connection.provider_rate_limited': providerRateLimited,
  'connection.reauthorization_required': {
    sentence: 'The connection this step uses needs to be reconnected.',
    advice: 'Reconnect it in Connections, then replay the run.',
    fix: 'reconnect',
  },
  'connection.revoked': connectionRevoked,
  'connection.provider_rejected': credentialsRejected,
  'connection.credential_rejected': credentialsRejected,
  'connection.provider_invalid_response': {
    sentence: 'The service sent back a response Pertexo couldn’t read.',
    advice:
      'Replay the run later. If it keeps happening, check the service’s status page.',
  },
  ...OAUTH2_STEP_ERRORS,
  'run.outcome_unknown': outcomeUnknown,
  'node.outcome_unknown': outcomeUnknown,
  'execution.deadline_exceeded': {
    sentence: 'The run reached its deadline before this step finished.',
    advice:
      'Replay with a later deadline, or raise the workflow’s maximum run duration in Settings.',
  },
  'execution.canceled': {
    sentence: 'The run was stopped before this step finished.',
    advice: 'Replay the run if the work still needs to happen.',
  },
  'execution.variable_missing': {
    sentence:
      'A workspace variable used by this step is missing from the captured set.',
    advice:
      'Add the variable or update the mapping, then start a new run. Replay and recovery keep the original values.',
  },
  'preview.variable_missing': {
    sentence: 'A workspace variable used by this preview is missing.',
    advice: 'Add it in Variables, then start a new preview.',
  },
  'execution.expression_failed': expressionFailed,
  'preview.expression_failed': expressionFailed,
  'execution.expression_limit_exceeded': expressionLimit,
  'preview.expression_limit_exceeded': expressionLimit,
  'execution.expression_timed_out': {
    sentence: 'An expression in this step took longer than it’s allowed to.',
    advice:
      'This can happen on a busy server, so the step tries again. If it keeps failing, simplify the expression or give it less data.',
  },
  'execution.expression_unavailable': {
    sentence: 'The server was too busy to work out an expression in this step.',
    advice:
      'Nothing is wrong with the step. Replay the run once the server is less busy.',
  },
  'execution.attempt_invalid': {
    sentence:
      'One of this step’s inputs couldn’t be worked out, so the step didn’t run.',
    advice:
      'Check Data in for the value this step received. If the run input was wrong, correct it in Replay. If a mapping was wrong, fix it in Build and publish before replaying.',
  },
  'execution.loop_results_too_large': {
    sentence:
      'The For each results feeding this step were too large to pass on.',
    advice:
      'Return less from the loop’s last step, such as only the fields later steps use, then replay the run.',
  },
  'artifact.unavailable': {
    sentence: 'A file this step needed wasn’t available.',
    advice: 'Replay the run once the file is available again.',
  },
  // What a step's own executor reports, by kind of failure.
  'execution.provider': {
    sentence: 'The service this step calls answered with an error.',
    advice:
      'Check what the step sent under Input & output, fix it in Build if needed, then replay. HTTP Request can return error answers to the workflow instead: turn on Return error responses.',
  },
  'execution.authentication': credentialsRejected,
  'execution.rate_limit': providerRateLimited,
  'execution.network': {
    sentence: 'This step couldn’t reach the service it calls.',
    advice:
      'Check the address and that the service is up, then replay the run.',
  },
  'execution.timeout': {
    sentence: 'The service this step calls didn’t answer in time.',
    advice:
      'Replay the run later, or raise the step’s timeout in Build if the service is slow.',
  },
  'execution.configuration': {
    sentence: 'This step’s setup couldn’t be used.',
    advice: 'Check its settings in Build, publish, then replay the run.',
  },
  'execution.internal': {
    sentence: 'Something went wrong inside this step.',
    advice:
      'Replay the run. If it keeps happening, send support the code below.',
  },
  'execution.output_invalid': {
    sentence: 'This step returned a value Pertexo couldn’t keep.',
    advice:
      'Return a smaller or simpler value from the step, publish, then replay the run.',
  },
  'code.interrupted': CODE_INTERRUPTED_COPY,
  'code.runtime_error': {
    sentence: 'The code threw an error.',
    advice:
      'Read the error and logs below, fix the code in Build, publish, then replay the run.',
  },
  'code.syntax_error': {
    sentence: 'The code has a syntax error, so it didn’t run.',
    advice: 'Fix it in Build, publish, then replay the run.',
  },
  ...MODEL_STEP_ERRORS,
  'code.timeout': {
    sentence: 'The code ran past its time limit.',
    advice:
      'Make it do less per run or raise its time limit in Build, then replay.',
  },
  'code.memory_limit': {
    sentence: 'The code used more memory than it’s allowed.',
    advice: 'Process less data at once, publish, then replay the run.',
  },
  'code.output_invalid': {
    sentence: 'The code returned a value Pertexo can’t pass on.',
    advice:
      'Return plain JSON: no undefined, dates, functions or very large values. Then replay.',
  },
  'code.module_refused': {
    sentence: 'The code imported a module that isn’t allowed.',
    advice: 'Use only the modules the Code step offers, then replay the run.',
  },
  'code.runner_busy': {
    sentence: `Every Code runner slot stayed busy for ${formatTimeSpan(CODE_LIMITS.slotWaitSeconds)}, so this step stopped waiting. The code didn’t run.`,
    advice:
      'Replay the run when fewer Code steps are running, or ask your administrator to let more Code steps run at once.',
  },
  'code.runner_unavailable': {
    sentence: 'The Code runner stopped or couldn’t be reached.',
    advice:
      'The step runs again if its retries allow. If this keeps happening, ask your administrator to check the Code runner, then replay the run.',
  },
};

const fallback: StepErrorCopy = {
  sentence: 'This step stopped with an error.',
  advice:
    'The code below tells support exactly what happened. Replay the run if repeating this step is safe.',
};

/** An expiry reads differently for an approval, a form and a callback. */
const EXPIRED_BY_STEP: Readonly<Record<string, StepErrorCopy>> = {
  'core.approval': {
    sentence: 'Nobody approved or rejected this before it expired.',
    advice:
      'Check who can approve it and how long it waits. Replay to ask again; a failure route can handle expiry.',
  },
  'core.request_input': {
    sentence: 'Nobody filled in this form before it expired.',
    advice:
      'Check who can fill it in and how long it waits. Replay to ask again; a failure route can handle expiry.',
  },
  'core.wait': {
    sentence: 'The other service didn’t call back in time.',
    advice:
      'Check that it received this step’s URL and how long the step waits. Replay to wait again; a failure route can handle a timeout.',
  },
};

export function describeStepError(
  code: string,
  definitionKey?: string,
): StepErrorCopy {
  if (code === 'pending_task.expired' && definitionKey !== undefined) {
    const expired = EXPIRED_BY_STEP[definitionKey];
    if (expired !== undefined) return expired;
  }
  const known = knownCodes[code];
  if (known !== undefined) return known;
  if (code.startsWith('provider.')) return providerUnavailable;
  if (code.startsWith('connection.')) return credentialsRejected;
  return fallback;
}
