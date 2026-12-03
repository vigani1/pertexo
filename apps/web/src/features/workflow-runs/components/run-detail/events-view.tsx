import type { WorkflowRunEvent } from '@pertexo/contracts';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { Button } from '@/components/ui/button';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { describeRunEvent } from '../../model/timeline/event-copy';
import { Row } from '@/components/patterns/lists/row';

/**
 * A readable log of the run's events: offset from the start, the step's name
 * and what happened. The raw event type shows in mono on hover, for support.
 */
export function RunEventsView({
  events,
  truncatedCount,
  runStartMs,
  stepLabel,
  recoveryMessage,
  onViewOutput,
}: Readonly<{
  events: readonly WorkflowRunEvent[];
  truncatedCount: number;
  runStartMs: number;
  stepLabel: (event: WorkflowRunEvent) => string | undefined;
  recoveryMessage: string | undefined;
  onViewOutput: (invocationKey: string) => void;
}>) {
  const lines = events.map((event) =>
    describeRunEvent(event, runStartMs, stepLabel),
  );
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        What happened during the run, in the order it was recorded.
      </p>
      {recoveryMessage === undefined ? null : (
        <Notice tone="warning">{recoveryMessage}</Notice>
      )}
      {truncatedCount > 0 ? (
        <p className="text-xs text-subtle-foreground">
          {String(truncatedCount)} older events aren’t shown here.
        </p>
      ) : null}
      {lines.length === 0 ? (
        <p className="py-10 text-sm text-muted-foreground">
          Waiting for the run’s first event…
        </p>
      ) : (
        <ol aria-label="Run events" className="flex flex-col">
          {lines.map((line) => (
            <Row
              key={line.sequence}
              typography="body"
              className="group/event grid-cols-[4rem_1.25rem_minmax(0,1fr)_auto] items-start gap-x-2 px-1.5 py-2.5 sm:gap-x-3"
            >
              {/* Right-aligned, so offsets of any length line up at the end. */}
              <span className="pt-px text-right font-mono text-caption text-subtle-foreground">
                {line.offset}
              </span>
              <StatusMark display="mark" tone={line.tone} className="mt-0.5" />
              {/* The raw type trails the sentence on hover or focus without
                  taking a line of its own, so rows keep one line's height. */}
              <span className="min-w-0">
                {line.step === undefined ? null : (
                  <b className="font-semibold">{line.step} · </b>
                )}
                {line.sentence}{' '}
                <span className="ml-1.5 font-mono text-caption break-all text-subtle-foreground opacity-0 transition-opacity duration-(--duration-quick) group-focus-within/event:opacity-100 group-hover/event:opacity-100 motion-reduce:transition-none">
                  {line.rawType}
                </span>
              </span>
              {line.hasOutput && line.invocationKey !== undefined ? (
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => {
                    if (line.invocationKey !== undefined)
                      onViewOutput(line.invocationKey);
                  }}
                >
                  View output
                </Button>
              ) : (
                <span />
              )}
            </Row>
          ))}
        </ol>
      )}
    </div>
  );
}
