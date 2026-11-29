export class WorkflowTestError extends Error {
  override readonly name = 'WorkflowTestError';
  constructor(
    readonly reason:
      | 'draft_changed'
      | 'cases_changed'
      | 'cases_required'
      | 'case_invalid'
      | 'case_input_contract_mismatch'
      | 'evaluation_empty'
      | 'evaluation_case_limit'
      | 'evaluation_column_missing'
      | 'evaluation_expectation_invalid'
      | 'evaluation_input_invalid'
      | 'evaluation_effectful'
      | 'evaluation_pin_required'
      | 'samples_changed'
      | 'stale_sample'
      | 'pin_invalid'
      | 'not_supported'
      | 'effects_acknowledgement_required'
      | 'effects_changed'
      | 'already_running'
      | 'not_found',
  ) {
    super(`workflow.test_${reason}`);
  }
}
