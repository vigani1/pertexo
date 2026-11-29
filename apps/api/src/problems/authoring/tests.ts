import { errorRegistration } from '../../platform/http/problems/error-registry.js';
import {
  NodeTestRequestError,
  NodeTestInvalidError,
} from '../../node-testing/node-test.errors.js';

import { WorkflowStepSampleError } from '@pertexo/core/authoring';

import { sampleApplicationError } from './samples.js';
import {
  PreviewIdempotencyConflictError,
  PreviewAdmissionDeniedError,
  PriorPreviewInputUnavailableError,
  WorkflowTestError,
} from '@pertexo/core/previews';
import { applicationError } from '../../platform/http/index.js';
import { WORKFLOW_TEST_SUITE_MAX_CASES } from '@pertexo/workflow-model';
import {
  formatByteSize,
  formatCount,
  STORED_EXECUTION_VALUE_LIMITS,
  StoredExecutionValueInvalidError,
} from '@pertexo/node-sdk';

export const nodeTestProblems = [
  errorRegistration(PreviewAdmissionDeniedError, (error) => {
    if (error.reason === 'actor') return applicationError('resource.not_found');
    if (error.reason === 'draft')
      return applicationError('workflow.revision_conflict', {
        safeDetail:
          'The saved draft changed. Refresh the draft and prepare the step test again.',
      });
    return applicationError('workflow.invalid', {
      safeDetail: 'The prepared step test expired. Prepare the test again.',
    });
  }),
  errorRegistration(PreviewIdempotencyConflictError, () =>
    applicationError('request.idempotency_conflict', {
      safeDetail: 'The idempotency key was already used for another request.',
    }),
  ),
  errorRegistration(StoredExecutionValueInvalidError, () => {
    return applicationError('workflow.invalid', {
      safeDetail: `Keep test input within ${formatByteSize(STORED_EXECUTION_VALUE_LIMITS.inlineBytes)}, depth ${String(STORED_EXECUTION_VALUE_LIMITS.depth)} and ${formatCount(STORED_EXECUTION_VALUE_LIMITS.members)} values. Split larger input before testing.`,
    });
  }),

  errorRegistration(WorkflowTestError, (error) => {
    if (error.reason === 'case_input_contract_mismatch')
      return applicationError('workflow.input_contract_mismatch', {
        safeDetail: 'A saved case doesn’t match the current workflow inputs.',
      });
    const messages = {
      cases_changed:
        'The input cases or variables changed. Prepare the suite again.',
      cases_required: 'Save at least one input case before running the suite.',
      case_invalid:
        'A case names a step missing from the tested workflow. Review its expectations.',
      evaluation_empty: 'Add at least one row to the evaluation table.',
      evaluation_case_limit: `Use an evaluation table with at most ${String(WORKFLOW_TEST_SUITE_MAX_CASES)} rows.`,
      evaluation_column_missing:
        'A mapped column is unavailable. Refresh the table and review the mapping.',
      evaluation_expectation_invalid:
        'A row produces invalid or duplicate expectations. Review the mapped expectation columns.',
      evaluation_input_invalid:
        'A row exceeds the test input limits. Reduce the number or size of its mapped columns.',
      evaluation_effectful:
        'Pin steps with side effects or select a workflow version that can run safely.',
      evaluation_pin_required:
        'Pin the output of each Call or human task before starting the evaluation.',
      draft_changed: 'The draft changed. Save and prepare the test again.',
      samples_changed: 'The pins changed. Review them before testing again.',
      not_supported: 'Workflow testing is unavailable on this server.',
      pin_invalid:
        'A branching step’s pin must select a valid output path. Pin a successful result or correct its selectedPort before testing.',
      stale_sample:
        'A pin is stale or expired. Confirm, replace or remove it before testing.',
      effects_changed:
        'The steps with effects changed. Prepare the test again and review the current list.',
      effects_acknowledgement_required:
        'Confirm the listed steps may change real data before testing.',
      already_running:
        'You already have a test running for this workflow. Cancel it or wait for it to finish.',
      not_found: 'That retained workflow test is unavailable.',
    };
    return applicationError(
      error.reason === 'not_found' ? 'resource.not_found' : 'workflow.invalid',
      { safeDetail: messages[error.reason] },
    );
  }),
  errorRegistration(WorkflowStepSampleError, (error) => {
    return sampleApplicationError(error);
  }),

  errorRegistration(NodeTestRequestError, (error) => {
    if (error.code === 'idempotency_required') {
      return applicationError('request.invalid', {
        safeDetail: 'Idempotency-Key is required for test_execute.',
      });
    }
    return applicationError('request.idempotency_conflict', {
      safeDetail: 'The idempotency key was already used for another request.',
    });
  }),
  errorRegistration(NodeTestInvalidError, (error) => {
    return applicationError('workflow.invalid', {
      safeDetail: 'The selected node is not valid for preview.',
      details: { issues: error.issues },
    });
  }),
  errorRegistration(PriorPreviewInputUnavailableError, () => {
    return applicationError('workflow.invalid', {
      safeDetail: 'The selected prior preview output is unavailable.',
    });
  }),
];
