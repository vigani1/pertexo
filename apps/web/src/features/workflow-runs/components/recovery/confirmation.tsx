import { Button } from '@/components/ui/button';
import { useState } from 'react';
import {
  ConfirmDialog,
  ConfirmationDetails,
} from '@/components/patterns/actions/confirm-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { DeadlineField } from '@/components/patterns/dates/deadline-field';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import { formatDateTime } from '@/lib/format/time';
import { runDeadlineProblem } from '../../model/commands/run-intent';
import type { EligibleRecovery } from '../../model/commands/recovery';
import type { useRunRecovery } from '../../data/mutations/use-run-recovery';
import { pluralWord } from '@/lib/format/count';
type RecoveryCommand = ReturnType<typeof useRunRecovery>;
export function RecoveryConfirmation({
  preview,
  command,
  open,
  onOpenChange,
  newerVersionNumber,
  onReplay,
}: Readonly<{
  preview: EligibleRecovery;
  command: RecoveryCommand;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The version published since this run, when there is one. */
  newerVersionNumber: number | undefined;
  onReplay: () => void;
}>) {
  const [deadline, setDeadline] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const validation = useFieldValidation<'deadline'>();
  const possible = preview.effectRisk === 'possible_effects';
  const unknown = preview.effectRisk === 'unknown_outcome';
  const needsAcknowledgement = possible || unknown;
  const locked = command.pending || command.unconfirmed;
  async function confirm() {
    if (command.unconfirmed) {
      await command.retry();
      return;
    }
    if (!validation.submit({ deadline: runDeadlineProblem(deadline) })) return;
    const trimmed = deadline.trim();
    const accepted = await command.startNew({
      workflowVersionId: preview.workflowVersionId,
      nodeRunId: preview.nodeRunId,
      ...(trimmed === ''
        ? {}
        : { deadlineAt: new Date(trimmed).toISOString() }),
      ...(possible && acknowledged
        ? { acknowledgePossibleEffects: true as const }
        : {}),
      ...(unknown && acknowledged
        ? { acknowledgeUnknownOutcome: true as const }
        : {}),
    });
    if (accepted) onOpenChange(false);
  }
  const idleConfirmLabel = needsAcknowledgement
    ? 'Retry anyway'
    : 'Retry from this step';
  const confirmationBlocked =
    command.expired ||
    (!command.unconfirmed && needsAcknowledgement && !acknowledged);
  return (
    <ConfirmDialog
      state={{
        open: open,
        onOpenChange: onOpenChange,
        locked: command.pending,
      }}
      title="Retry from this step"
      description={
        <span className="break-words">
          Start a new run of v{String(preview.versionNumber)} at{' '}
          {preview.nodeLabel ?? 'the step that failed'}. Earlier steps use their
          saved results. This retry uses the original run input and current
          connections.
        </span>
      }
      onSubmit={confirm}
      submitDisabled={command.pending || confirmationBlocked}
      actions={{
        cancel: {
          kind: 'close',
          label: 'Cancel',
          variant: 'ghost',
          disabled: command.pending,
        },
        confirm: {
          label: command.unconfirmed ? 'Retry same request' : idleConfirmLabel,
          type: 'submit',
          variant: 'primary',
          pending: command.pending,
          pendingLabel: 'Checking acceptance…',
          disabled: confirmationBlocked,
        },
      }}
    >
      <ConfirmationDetails
        error={command.error}
        tone={command.unconfirmed ? 'warning' : 'destructive'}
      >
        {newerVersionNumber === undefined ? null : (
          <NewerVersionNotice
            newer={newerVersionNumber}
            current={preview.versionNumber}
            onReplay={onReplay}
          />
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <StatusMark tone="success">
            {String(preview.reusedCount)} earlier{' '}
            {pluralWord(preview.reusedCount, 'step')} reused
          </StatusMark>
          <span className="text-muted-foreground">
            Saved {formatDateTime(preview.sourceCompletedAt)}
          </span>
        </div>
        {needsAcknowledgement ? (
          <label className="flex items-start gap-3 text-sm">
            <Checkbox
              className="mt-0.5"
              checked={acknowledged}
              disabled={locked}
              onCheckedChange={setAcknowledged}
            />
            <span>
              {unknown
                ? "We don't know whether this step reached the service. Retrying can repeat its effect. I want to retry it anyway."
                : 'This step reached the service and may have partly taken effect. I want to retry it anyway.'}
            </span>
          </label>
        ) : null}
        <DeadlineField
          value={deadline}
          error={validation.error('deadline')}
          disabled={locked}
          register={validation.register('deadline')}
          onChange={(text) => {
            setDeadline(text);
            validation.change('deadline', runDeadlineProblem(text));
          }}
        />
        {command.unconfirmed ? (
          <p className="text-sm text-muted-foreground">
            The same request is kept while this run page stays open, including
            when you close this dialog. Retrying checks acceptance. It does not
            request a second run. Reloading or leaving loses this in-memory
            request.
          </p>
        ) : null}
      </ConfirmationDetails>
    </ConfirmDialog>
  );
}

/** A recovery run stays on its version, so point at what can run the fix. */
function NewerVersionNotice({
  newer,
  current,
  onReplay,
}: Readonly<{ newer: number; current: number; onReplay: () => void }>) {
  return (
    <Notice
      action={
        <Button type="button" variant="outline" onClick={onReplay}>
          Replay on v{String(newer)}
        </Button>
      }
    >
      v{String(newer)} has been published since. Retrying stays on v
      {String(current)}, because it reuses that version’s saved results. To run
      the fix, replay from the start.
    </Notice>
  );
}
