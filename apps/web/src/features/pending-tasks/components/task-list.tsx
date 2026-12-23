import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { PendingTaskListQuery } from '@pertexo/contracts';
import { LoadMore } from '@/components/patterns/lists/load-more';
import { RowList } from '@/components/patterns/lists/row';
import { QueryView } from '@/components/patterns/states/query-view';
import { InboxIcon, SearchXIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { SkeletonRows } from '@/components/patterns/states/loading';
import { CLOCK_TICK, useNow } from '@/lib/hooks/use-now';
import { tasksQueryOptions } from '../data/tasks.queries';
import type { TaskScope } from '../data/tasks.api';
import { bySoonestDeadline } from '../model/task-presentation';
import { TaskRow } from './task-row';
function NoTasks({
  compact,
  waiting,
  onShowAll,
}: Readonly<{
  compact: boolean;
  waiting: boolean;
  onShowAll?: (() => void) | undefined;
}>) {
  if (compact)
    return (
      <p className="py-4 text-sm text-muted-foreground">
        {waiting
          ? 'No requests waiting for you.'
          : 'No requests match this view.'}
      </p>
    );
  return (
    <Empty>
      <EmptyMedia>
        {waiting ? (
          <InboxIcon aria-hidden="true" />
        ) : (
          <SearchXIcon aria-hidden="true" />
        )}
      </EmptyMedia>
      <EmptyTitle>
        {waiting ? 'Nothing is waiting' : 'No requests here'}
      </EmptyTitle>
      <EmptyDescription>
        {waiting
          ? 'When a workflow needs an approval or a person’s input, it pauses and asks here.'
          : 'Try another status or show everyone’s requests.'}
      </EmptyDescription>
      {onShowAll === undefined ? null : (
        <EmptyActions>
          <Button type="button" variant="outline" onClick={onShowAll}>
            Show all statuses
          </Button>
        </EmptyActions>
      )}
    </Empty>
  );
}

export function TaskList({
  scope,
  filters,
  compact = false,
  selectedTaskId,
  onShowAllStatuses,
}: Readonly<{
  scope: TaskScope;
  filters: Omit<PendingTaskListQuery, 'after'>;
  compact?: boolean;
  selectedTaskId?: string | undefined;
  onShowAllStatuses?: () => void;
}>) {
  const query = useInfiniteQuery(tasksQueryOptions(scope, filters));
  const { runId, view, status, kind } = filters;
  const requestSearch =
    runId === undefined ? { view, status, kind } : undefined;
  // Expiry reads "expires in 12 minutes"; a minute's tick keeps it honest.
  const nowMs = useNow({ intervalMs: CLOCK_TICK.relativeTime });
  return (
    <QueryView
      query={query}
      resource="Requests"
      loading={<SkeletonRows label="Loading requests" rows={compact ? 2 : 4} />}
    >
      {(data) => {
        const items = data.pages.flatMap((page) => page.items);
        // Waiting requests come soonest deadline first, within the pages
        // loaded so far.
        const ordered =
          filters.status === 'pending' ? items.sort(bySoonestDeadline) : items;
        return (
          <div>
            {!compact && filters.status === 'pending' && items.length > 0 ? (
              <p className="mb-3 text-sm text-muted-foreground">
                {query.hasNextPage
                  ? 'Loaded requests, soonest deadline first'
                  : 'Pending, soonest deadline first'}
              </p>
            ) : null}
            {items.length === 0 ? (
              <NoTasks
                compact={compact}
                waiting={status === 'pending'}
                onShowAll={status === 'all' ? undefined : onShowAllStatuses}
              />
            ) : (
              <RowList aria-label="Requests">
                {(compact ? ordered.slice(0, 5) : ordered).map((task) => (
                  <TaskRow
                    key={task.id}
                    scope={scope}
                    task={task}
                    nowMs={nowMs}
                    selected={task.id === selectedTaskId}
                    inDetail={selectedTaskId !== undefined}
                    search={requestSearch}
                  />
                ))}
              </RowList>
            )}
            {compact ? (
              <Link
                to="/w/$workspaceId/requests"
                search={{ view: 'mine', status: 'pending' }}
                params={{ workspaceId: scope.workspaceId }}
                className="mt-3 inline-block text-sm underline underline-offset-4"
              >
                View all requests
              </Link>
            ) : (
              <LoadMore
                hasNextPage={query.hasNextPage}
                loading={query.isFetchingNextPage}
                failed={query.isFetchNextPageError}
                error={query.error}
                subject="requests"
                onLoadMore={() => void query.fetchNextPage()}
              />
            )}
          </div>
        );
      }}
    </QueryView>
  );
}
export function PendingTasks({
  scope,
  runId,
  kind,
}: Readonly<{
  scope: TaskScope;
  runId?: string;
  kind?: 'approval' | 'input_request';
}>) {
  return (
    <section
      aria-label="Requests"
      className="rounded-xl border border-border p-4"
    >
      <h2 className="font-medium">Requests</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {requestCaption({ runId, kind })}
      </p>
      <TaskList
        scope={scope}
        filters={
          runId === undefined
            ? {
                view: 'mine',
                status: 'pending',
                ...(kind === undefined ? {} : { kind }),
              }
            : { view: 'all', status: 'all', runId }
        }
        compact
      />
    </section>
  );
}

function requestCaption({
  runId,
  kind,
}: Readonly<{
  runId: string | undefined;
  kind: 'approval' | 'input_request' | undefined;
}>): string {
  if (runId !== undefined) return 'Approvals and requested input for this run.';
  return kind === 'input_request'
    ? 'Input waiting for your response.'
    : 'Approvals and input waiting for your response.';
}
