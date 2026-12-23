import { SheetClose, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ExpiredAttemptNotice } from '@/components/patterns/states/expired-attempt-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import type { useWorkflowImportCommand } from '../../data/portability/mutations';
export function WorkflowImportActions({
  commandState,
  onStartAnotherImport,
  onOpenWorkflow,
  onSubmitImport,
  onRetryImport,
  preview,
  access,
}: Readonly<{
  commandState: ReturnType<typeof useWorkflowImportCommand>['state'];
  onStartAnotherImport: () => void;
  onOpenWorkflow: (workflowId: string) => void;
  onSubmitImport: () => void;
  onRetryImport: () => void;
  preview: Readonly<{
    pending: boolean;
    /** Everything the check needs is filled in. */
    ready: boolean;
    onCheck: () => void;
  }>;
  access: Readonly<{
    accessDenied: boolean;
    canImport: boolean;
  }>;
}>) {
  const { accessDenied, canImport } = access;
  const createdId =
    commandState.kind === 'confirmed' ? commandState.workflowId : undefined;
  const uncertain = commandState.kind === 'uncertain';
  const created = createdId !== undefined && !accessDenied;
  // One next step at a time: importing follows a check that passed.
  const checking = commandState.kind === 'editable' && !canImport;
  return (
    <SheetFooter>
      <SheetClose render={<Button type="button" variant="ghost" />}>
        {uncertain || commandState.kind === 'confirmed' ? 'Close' : 'Cancel'}
      </SheetClose>
      {created ? (
        <>
          <Button variant="outline" onClick={onStartAnotherImport}>
            Import another
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onOpenWorkflow(createdId);
            }}
          >
            Open workflow
          </Button>
        </>
      ) : null}
      {!created && checking ? (
        <ProgressButton
          key="next"
          variant="primary"
          pending={preview.pending}
          pendingLabel="Checking…"
          disabled={accessDenied || !preview.ready}
          onClick={preview.onCheck}
        >
          {commandState.failure?.recovery === 'preview'
            ? 'Preview again'
            : 'Preview import'}
        </ProgressButton>
      ) : null}
      {created || checking ? null : (
        <ProgressButton
          key="next"
          variant="primary"
          pending={commandState.kind === 'sending'}
          pendingLabel="Importing…"
          disabled={accessDenied || (!uncertain && !canImport)}
          onClick={uncertain ? onRetryImport : onSubmitImport}
        >
          {uncertain ? 'Retry exact import' : 'Import unpublished draft'}
        </ProgressButton>
      )}
    </SheetFooter>
  );
}

/** One visible feedback owner for a command result or its source-read failure. */
export function WorkflowImportFeedback({
  state,
  error,
  denied,
  onStartNewAttempt,
}: Readonly<{
  state: ReturnType<typeof useWorkflowImportCommand>['state'];
  error: string | undefined;
  denied: boolean;
  onStartNewAttempt: () => void;
}>) {
  let failure = error;
  if (state.kind === 'editable' && state.failure !== undefined)
    failure = state.failure.message;
  if (state.kind === 'uncertain')
    failure =
      'We couldn’t confirm whether the workflow was imported. Retrying is safe — it won’t make a duplicate.';
  return (
    <>
      {state.kind === 'expired' ? (
        <ExpiredAttemptNotice onNewAttempt={onStartNewAttempt} />
      ) : null}
      {failure === undefined ? null : (
        <Notice tone="destructive" className="mt-4">
          {failure}
        </Notice>
      )}
      {state.kind === 'confirmed' && !denied ? (
        <Notice tone="success" className="mt-4">
          Draft created. Nothing runs until you publish it.
        </Notice>
      ) : null}
    </>
  );
}
