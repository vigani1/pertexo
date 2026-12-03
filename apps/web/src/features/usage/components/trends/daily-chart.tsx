import { useId } from 'react';
import {
  workflowRunStatusSchema,
  type UsageTrendsResponse,
} from '@pertexo/contracts';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { statusToneText } from '@/components/patterns/status/status-tone';
import { describeRunStatus } from '@/features/workflow-runs/public';
import { formatDurationMs, formatUtcDayMonth } from '@/lib/format/time';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { countFailureOutcomes } from '../../model/chart-window';
import { Disclosure } from '@/components/ui/disclosure';

const BASELINE = 176;

function segments(
  day: UsageTrendsResponse['days'][number],
  scale: number,
  appearance: 'outcomes' | 'failure-share',
) {
  if (appearance === 'failure-share') {
    const failed = countFailureOutcomes(day.byStatus);
    const cap = BASELINE - (day.total - failed) * scale;
    return [
      ...(day.total === failed
        ? []
        : [
            { key: 'other', tone: 'success' as const, from: BASELINE, to: cap },
          ]),
      ...(failed === 0
        ? []
        : [
            {
              key: 'failed',
              tone: 'failure' as const,
              from: cap,
              to: cap - failed * scale,
            },
          ]),
    ];
  }
  let bottom = BASELINE;
  return workflowRunStatusSchema.options.flatMap((status) => {
    const count = day.byStatus[status];
    const end = bottom - count * scale;
    const segment = {
      key: status,
      tone: describeRunStatus({ status }).tone,
      from: bottom,
      to: end,
    };
    bottom = end;
    return count === 0 ? [] : [segment];
  });
}
export function DailyChart({
  snapshot,
  appearance = 'outcomes',
  timeZone = 'UTC',
}: Readonly<{
  snapshot: Pick<UsageTrendsResponse, 'days' | 'byStatus'>;
  appearance?: 'outcomes' | 'failure-share';
  timeZone?: string;
}>) {
  const peak = Math.max(0, ...snapshot.days.map((day) => day.total));
  return (
    <div className="min-w-0 max-w-full space-y-4">
      {peak === 0 ? (
        <p className="text-sm text-muted-foreground">No runs in this period.</p>
      ) : (
        <figure className="space-y-4">
          <DailyChartPlot
            days={snapshot.days}
            appearance={appearance}
            timeZone={timeZone}
            peak={peak}
          />
          {appearance === 'outcomes' ? (
            <figcaption className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              {workflowRunStatusSchema.options
                .filter((status) => snapshot.byStatus[status] > 0)
                .map((status) => (
                  <StatusMark
                    key={status}
                    tone={describeRunStatus({ status }).tone}
                  >
                    {describeRunStatus({ status }).label}
                  </StatusMark>
                ))}
            </figcaption>
          ) : null}
        </figure>
      )}
      <Disclosure summary="Daily data">
        <div
          className="mt-3 max-h-96 min-w-0 max-w-full overflow-auto rounded-lg border border-border focus-ring"
          tabIndex={0}
          role="region"
          aria-label="Daily run counts"
        >
          <table className="w-full min-w-[40rem] text-left tabular-nums">
            <caption className="sr-only">
              Daily outcomes and elapsed durations in {timeZone}
            </caption>
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2 whitespace-nowrap">
                  Day
                </th>
                {workflowRunStatusSchema.options.map((status) => (
                  <th key={status} scope="col" className="px-2 py-2">
                    {describeRunStatus({ status }).label}
                  </th>
                ))}
                <th scope="col" className="px-2">
                  Average
                </th>
                <th scope="col" className="px-2">
                  Slowest
                </th>
              </tr>
            </thead>
            <tbody>
              {snapshot.days.map((day) => (
                <tr key={day.day} className="border-t border-border">
                  <th
                    scope="row"
                    className="px-3 py-2 font-medium whitespace-nowrap"
                  >
                    <time dateTime={day.day}>{formatUtcDayMonth(day.day)}</time>
                  </th>
                  {workflowRunStatusSchema.options.map((status) => (
                    <td key={status} className="px-2">
                      {day.byStatus[status]}
                    </td>
                  ))}
                  <td className="px-2">
                    {formatDurationMs(day.elapsed.averageMs)}
                  </td>
                  <td className="px-2">
                    {formatDurationMs(day.elapsed.slowestMs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Disclosure>
    </div>
  );
}

function DailyChartPlot({
  days,
  appearance,
  timeZone,
  peak,
}: Readonly<{
  days: UsageTrendsResponse['days'];
  appearance: 'outcomes' | 'failure-share';
  timeZone: string;
  peak: number;
}>) {
  const title = useId();
  const scale = 156 / peak;
  return (
    <div role="img" aria-labelledby={title} className="space-y-2">
      <p id={title} className="sr-only">
        Daily runs by outcome, {timeZone}. Exact counts are in Daily data below.
      </p>
      <p className="text-xs text-muted-foreground">
        Peak {peak.toLocaleString(FORMAT_LOCALE)} runs in a day
      </p>
      <div
        className="relative grid h-44 border-b border-border"
        style={{
          gridTemplateColumns: `repeat(${String(days.length)}, minmax(0, 1fr))`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-border"
        />
        {days.map((day) => (
          <svg
            key={day.day}
            aria-hidden="true"
            viewBox={`0 0 12 ${String(BASELINE)}`}
            preserveAspectRatio="none"
            className="h-44 w-full overflow-hidden"
          >
            <title>
              {formatUtcDayMonth(day.day)}: {day.total} runs
            </title>
            {segments(day, scale, appearance).map((segment) => (
              <rect
                key={segment.key}
                x={2}
                y={segment.to}
                width={8}
                height={segment.from - segment.to}
                fill="currentColor"
                className={
                  segment.key === 'other'
                    ? 'text-muted-foreground/70'
                    : statusToneText[segment.tone]
                }
              />
            ))}
          </svg>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between text-micro text-muted-foreground"
      >
        {days
          .filter(
            (_, index) =>
              index === 0 ||
              index === days.length - 1 ||
              index % Math.ceil(days.length / 5) === 0,
          )
          .map((day) => (
            <span key={day.day}>{formatUtcDayMonth(day.day)}</span>
          ))}
      </div>
    </div>
  );
}
