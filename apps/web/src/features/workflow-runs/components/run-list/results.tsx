import type {
  AccessibleWorkspace,
  WorkflowRunListItem,
} from '@pertexo/contracts';
import type { ReactNode } from 'react';
import { LoadMore } from '@/components/patterns/lists/load-more';
import {
  FailedReadState,
  QueryView,
} from '@/components/patterns/states/query-view';
import { SkeletonThread } from '@/components/ui/skeleton';
import { isApiError } from '@/lib/api/error';
import type { ApiClient } from '@/lib/api/client';
import { filterRunsByTrigger } from '../../model/list/runs';
import {
  clearedRunSearch,
  hasRunFilters,
  localDateValue,
  type RunSearch,
} from '../../model/list/run-search';
import type { RunHistoryQuery } from '../../hooks/use-run-history';
import { CLOCK_TICK, useNow } from '@/lib/hooks/use-now';
import { RunLoom } from '../loom/view';
import { RunList } from './view';
import { NoMatchingRuns, RunListSkeleton, RunsUnavailable } from './states';
import type { RunListVariant } from './row-layout';

const HOUR_MS = 3_600_000;

/**
 * Loading, failure, empty, stale and loaded states for a run list, shared by
 * the workspace Runs page and a workflow's Runs tab.
 */
/** A 404 means the runs aren't there for this person, not a failed read. */
function runsUnavailable(error: unknown) {
  return isApiError(error) && error.status === 404 ? (
    <RunsUnavailable />
  ) : undefined;
}

export function RunResults({
  search,
  onSearchChange,
  query,
  runs,
  variant,
  noRuns,
  scope,
}: Readonly<{
  search: RunSearch;
  onSearchChange: (search: RunSearch) => void;
  query: RunHistoryQuery;
  runs: readonly WorkflowRunListItem[];
  variant: RunListVariant;
  /** What to say, and where to go, before anything has run here. */
  noRuns: ReactNode;
  scope: Readonly<{
    apiClient: ApiClient;
    userId: string;
    workspace: AccessibleWorkspace;
  }>;
}>) {
  const { apiClient, userId, workspace } = scope;

  const oldest = runs.at(-1);
  const visible = filterRunsByTrigger(runs, search.trigger);
  const refreshing =
    query.isPlaceholderData ||
    (query.isRefetching && !query.isFetchingNextPage);
  const empty = hasRunFilters(search) ? (
    <NoMatchingRuns
      partial={search.trigger !== undefined && query.hasNextPage}
      onClearFilters={() => {
        onSearchChange(clearedRunSearch(search));
      }}
    />
  ) : (
    noRuns
  );
  return (
    <QueryView
      query={query}
      resource="Runs"
      loading={<RunListSkeleton />}
      failure={runsUnavailable}
      error={(failed) => (
        <FailedReadState title="Runs couldn’t be loaded" {...failed} />
      )}
    >
      {() => (
        <div
          className="relative flex flex-col gap-4"
          aria-busy={query.isFetching}
        >
          {/* Laid over the top edge, so a refresh never moves the list. */}
          {refreshing ? (
            <SkeletonThread className="absolute inset-x-0 -top-3" />
          ) : null}
          {visible.length === 0 ? empty : null}
          {visible.length > 0 && search.view === 'loom' ? (
            <RunsLoomView
              runs={visible}
              search={search}
              workspaceId={workspace.id}
            />
          ) : null}
          {visible.length > 0 && search.view !== 'loom' ? (
            <RunList
              apiClient={apiClient}
              userId={userId}
              workspace={workspace}
              runs={visible}
              variant={variant}
              partial={query.hasNextPage}
              oldestLoadedDay={
                oldest === undefined
                  ? undefined
                  : localDateValue(Date.parse(oldest.createdAt))
              }
            />
          ) : null}
          <LoadMore
            subject="runs"
            hasNextPage={query.hasNextPage}
            loading={query.isFetchingNextPage || query.isPlaceholderData}
            failed={query.isFetchNextPageError}
            error={query.error}
            onLoadMore={() => void query.fetchNextPage()}
          />
        </div>
      )}
    </QueryView>
  );
}

/** The Runs page's Loom view: the loaded runs, from the filter start to now. */
function RunsLoomView({
  runs,
  search,
  workspaceId,
}: Readonly<{
  runs: readonly WorkflowRunListItem[];
  search: RunSearch;
  workspaceId: string;
}>) {
  const nowMs = useNow({ intervalMs: CLOCK_TICK.relativeTime, enabled: true });
  let earliest = nowMs - HOUR_MS;
  for (const run of runs)
    earliest = Math.min(earliest, Date.parse(run.startedAt ?? run.createdAt));
  const from =
    search.createdAtFrom === undefined
      ? earliest
      : Date.parse(search.createdAtFrom);
  const windowMs = Math.max(HOUR_MS, nowMs - from);
  return (
    <RunLoom
      runs={runs}
      windowMs={windowMs}
      windowLabel="the loaded runs’ time span"
      workspaceId={workspaceId}
    />
  );
}
