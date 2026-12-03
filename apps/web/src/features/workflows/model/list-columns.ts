/**
 * Shared by the column header and rows so both stay aligned. A list that
 * offers selection sets `--row-select` to make room for the bead before the
 * thread, so the bead never sits on anything.
 */
export const WORKFLOW_ROW_COLUMNS =
  'grid-cols-[calc(3.9rem_+_var(--row-select,0rem))_minmax(0,1fr)_auto] lg:grid-cols-[calc(3.9rem_+_var(--row-select,0rem))_minmax(0,1fr)_8rem_7rem_6rem]';
