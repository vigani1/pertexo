import { StatusMark } from '@/components/patterns/status/status-mark';
import { cn } from '@/lib/class-names';
import { stepTag } from '../../../model/step-inspection/copy';
import type { RunTimelineModel } from '../../../model/timeline/runs';
import { RunTimelineTrack } from './track';
import { Row } from '@/components/patterns/lists/row';

/**
 * The signature run view: one row per step invocation on a shared time
 * axis. Each row is a button that opens the step in the lens.
 */
export function RunTimeline({
  view,
  nowMs,
  active,
  selectedKey,
  onSelectStep,
}: Readonly<{
  view: RunTimelineModel;
  nowMs: number;
  active: boolean;
  selectedKey: string | undefined;
  onSelectStep: (key: string) => void;
}>) {
  const span = view.endMs - view.startMs;
  if (view.rows.length === 0)
    return (
      <div className="relative grid h-64 place-items-center overflow-hidden rounded-xl border border-surface-ink/6">
        <p className="relative text-sm text-muted-foreground">
          {active
            ? 'Waiting for the first step to start…'
            : 'No steps ran in this run.'}
        </p>
      </div>
    );
  return (
    // Columns follow the thread's own width, not the window's: beside the
    // step lens it is narrower than the screen.
    <div
      className={cn(
        '@container relative rounded-xl border border-surface-ink/6 px-2 pt-3 pb-2 @xl:px-4',
        // Lit while a step runs; a run that only waits stays quiet.
        active &&
          view.rows.some((row) => row.status === 'running') &&
          'live-edge',
      )}
    >
      <div
        aria-hidden="true"
        className="grid grid-cols-[9rem_minmax(0,1fr)] px-2.5 font-mono text-micro text-subtle-foreground @xl:grid-cols-[13rem_minmax(0,1fr)]"
      >
        <span />
        <div className="relative mr-3 h-5 @xl:mr-6">
          {view.ticks.map((tick) => (
            <span
              key={tick.offsetMs}
              className="absolute -translate-x-1/2 whitespace-nowrap first:translate-x-0"
              style={{ left: `${String((tick.offsetMs / span) * 100)}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      </div>
      <ol
        aria-label="Steps in this run"
        className="relative flex flex-col gap-1"
      >
        {view.rows.map((row) => {
          const selected = row.key === selectedKey;
          return (
            <Row key={row.key} frame="bare" selected={selected}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={`${row.label}: ${row.statusLabel}, ${stepTag(row, nowMs)}`}
                className="grid h-13 w-full grid-cols-[9rem_minmax(0,1fr)] items-center rounded-[inherit] px-2.5 text-left outline-none focus-ring @xl:grid-cols-[13rem_minmax(0,1fr)]"
                onClick={() => {
                  onSelectStep(row.key);
                }}
              >
                <span
                  className={cn(
                    'flex min-w-0 items-center gap-2.5 pr-3',
                    row.agentWork !== undefined && 'pl-4',
                  )}
                >
                  <StatusMark display="mark" tone={row.tone} />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate text-label font-semibold">
                      {row.label}
                    </span>
                    {row.kindLabel === undefined ? null : (
                      <span className="block truncate text-caption text-subtle-foreground">
                        {row.kindLabel}
                      </span>
                    )}
                  </span>
                </span>
                <span className="relative mr-3 h-full @xl:mr-6">
                  <RunTimelineTrack
                    view={view}
                    segments={row.segments}
                    tag={stepTag(row, nowMs)}
                    tone={row.tone}
                    nowMs={nowMs}
                  />
                </span>
              </button>
            </Row>
          );
        })}
      </ol>
    </div>
  );
}
