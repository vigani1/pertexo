import type { AccessibleWorkspace } from '@pertexo/contracts';
import { ActiveRunStep } from '@/features/workflow-runs/workflow-runs-views.public';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRightIcon } from 'lucide-react';
import { Row } from '@/components/patterns/lists/row';
import { RuleHeading } from '@/components/patterns/lists/rule-heading';
import { QueryView } from '@/components/patterns/states/query-view';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { localDateOf, shiftDays } from '@/components/ui/date-time-parts';
import { shownData } from '@/lib/api/error-copy';
import { localTimeZone } from '@/lib/format/time';
import { formatCount } from '@/lib/format/count';
import { CLOCK_TICK, useNow } from '@/lib/hooks/use-now';
import type { ApiClient } from '@/lib/api/client';
import { describeRunStatus } from '@/features/workflow-runs/public';
import {
  runDaysQueryOptions,
  runLoomQueryOptions,
} from '@/features/workflow-runs/workflow-runs-queries.public';

// A local day can be longer when the clocks change.
const TODAY_LOOKBACK_MS = 26 * 60 * 60 * 1000;

export function TodayRuns({
  apiClient,
  userId,
  workspace,
}: Readonly<{
  apiClient: ApiClient;
  userId: string;
  workspace: AccessibleWorkspace;
}>) {
  const workspaceId = workspace.id;
  const now = useNow({ intervalMs: CLOCK_TICK.relativeTime });
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const query = useQuery(
    runLoomQueryOptions(apiClient, userId, workspaceId, TODAY_LOOKBACK_MS),
  );
  const day = localDateOf(midnight);
  const counts = useQuery(
    runDaysQueryOptions(
      apiClient,
      { userId, workspaceId },
      {
        from: day,
        before: shiftDays(day, 1),
        timeZone: localTimeZone(),
      },
    ),
  );
  const days = shownData(counts);
  return (
    <section aria-labelledby="home-today" className="grid gap-3">
      <RuleHeading id="home-today">Today</RuleHeading>
      <QueryView query={query} resource="Today’s runs">
        {({ runs }) => {
          const unique = [
            ...new Map(runs.map((run) => [run.id, run])).values(),
          ];
          const today = unique.filter(
            (run) => Date.parse(run.createdAt) >= midnight.getTime(),
          );
          const current =
            unique.find((run) => run.status === 'running') ?? today[0];
          return current === undefined ? null : (
            <Row
              lift="pointer"
              className="-mx-3.5 grid-cols-[minmax(0,1fr)_auto] outline-none focus-ring"
              render={
                <Link
                  to="/w/$workspaceId/runs/$runId"
                  params={{ workspaceId, runId: current.id }}
                />
              }
            >
              <span className="min-w-0 wrap-anywhere">
                {current.workflowName ?? 'Open run'}
                <ActiveRunStep
                  run={current}
                  scope={{ apiClient, userId, workspace }}
                />
              </span>
              <StatusMark
                tone={describeRunStatus({ status: current.status }).tone}
              >
                {describeRunStatus({ status: current.status }).label}
              </StatusMark>
            </Row>
          );
        }}
      </QueryView>
      {days === undefined ? null : (
        <Row
          lift="pointer"
          className="-mx-3.5 grid-cols-[auto_minmax(0,1fr)_auto] outline-none focus-ring"
          render={<Link to="/w/$workspaceId/runs" params={{ workspaceId }} />}
        >
          <StatusMark tone="success" display="mark" />
          <span className="text-muted-foreground">
            {formatCount(days.items[0]?.finished ?? 0, 'run')} finished
          </span>
          <ChevronRightIcon
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
        </Row>
      )}
    </section>
  );
}
