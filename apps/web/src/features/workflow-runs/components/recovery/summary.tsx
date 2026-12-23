import type { ReactNode } from 'react';
import { Disclosure } from '@/components/ui/disclosure';
import { RuleHeading } from '@/components/patterns/lists/rule-heading';
import {
  StatusMark,
  type StatusTone,
} from '@/components/patterns/status/status-mark';
import { formatCount } from '@/lib/format/count';
import type { RunTimelineRow } from '../../model/timeline/runs';

const RECOVERY_STEP_PREVIEW = 5;

export function RecoverySummary({
  rows,
  actions,
  explanation,
  canCheckRetry,
  canReplay,
  compact,
}: Readonly<{
  rows: readonly RunTimelineRow[];
  actions: ReactNode;
  /** Asks the assistant why the run failed. */
  explanation: ReactNode;
  canCheckRetry: boolean;
  canReplay: boolean;
  compact: boolean;
}>) {
  const completed = rows.filter((row) => row.status === 'succeeded');
  const unfinished = rows.filter(
    (row) =>
      row.status === 'failed' ||
      row.status === 'timed_out' ||
      row.status === 'not_started',
  );
  const stepFacts = (
    <>
      <RecoveryFact title="Done, stays done" tone="success">
        {completed.length === 0 ? (
          'No completed steps were recorded.'
        ) : (
          <>
            {formatCount(completed.length, 'step')} completed.{' '}
            {stepNames(completed)}
          </>
        )}
      </RecoveryFact>
      <RecoveryFact title="Not done" tone="failure">
        {unfinished.length === 0 ? (
          'The run did not complete.'
        ) : (
          <>
            {formatCount(unfinished.length, 'step')} did not complete.{' '}
            {stepNames(unfinished)}
          </>
        )}
      </RecoveryFact>
    </>
  );
  const guidance = (
    <>
      {canCheckRetry
        ? 'A retry that uses saved results keeps earlier steps from running again.'
        : 'Review earlier effects before running again.'}
      {canReplay ? ' A full replay can repeat those effects.' : null}
    </>
  );

  return (
    <section
      aria-labelledby="run-recovery-title"
      className="grid w-full gap-3 md:gap-4"
    >
      <RuleHeading id="run-recovery-title">
        Where this leaves the run
      </RuleHeading>
      {compact ? (
        <>
          <p className="text-sm text-muted-foreground">{guidance}</p>
          <Disclosure
            summary={`${String(completed.length)} completed · ${String(unfinished.length)} incomplete`}
            appearance={{ look: 'framed', tone: 'strong' }}
            contentClassName="grid gap-3"
          >
            {stepFacts}
          </Disclosure>
        </>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-7">
          {stepFacts}
          <RecoveryFact title="Before you run again" tone="attention">
            {guidance}
          </RecoveryFact>
        </div>
      )}
      {/* On a phone the actions float at thumb height, so Explain is the one
          left here. */}
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {explanation}
      </div>
    </section>
  );
}

function RecoveryFact({
  title,
  tone,
  children,
}: Readonly<{ title: string; tone: StatusTone; children: ReactNode }>) {
  return (
    <div className="grid content-start gap-2">
      <h3 className="flex items-center gap-2 font-semibold">
        <StatusMark display="mark" tone={tone} />
        {title}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {children}
      </p>
    </div>
  );
}

function stepNames(rows: readonly RunTimelineRow[]) {
  const preview = rows
    .slice(0, RECOVERY_STEP_PREVIEW)
    .map((row) => row.label)
    .join(', ');
  const remaining = rows.length - RECOVERY_STEP_PREVIEW;
  return remaining > 0
    ? `${preview} and ${String(remaining)} more.`
    : `${preview}.`;
}
