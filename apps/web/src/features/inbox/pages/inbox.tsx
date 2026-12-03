import { NoticeKindFilter } from '../components/threads/kind-filter';
import type { ReactNode } from 'react';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
  WorkspaceInboxFilter,
  WorkspaceNoticeKind,
  WorkspaceInboxListResponse,
} from '@pertexo/contracts';
import {
  useInfiniteQuery,
  useQuery,
  type UseInfiniteQueryResult,
  type InfiniteData,
} from '@tanstack/react-query';
import { CheckCheckIcon, InboxIcon } from 'lucide-react';
import { LoadMore } from '@/components/patterns/lists/load-more';
import { RowList } from '@/components/patterns/lists/row';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { QueryView } from '@/components/patterns/states/query-view';
import { UnavailablePage } from '@/components/patterns/states/unavailable-page';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { Button } from '@/components/ui/button';
import { ProgressButton } from '@/components/ui/progress-button';
import { Skeleton, SkeletonThread } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ApiClient } from '@/lib/api/client';
import { isForbidden, isNotFound } from '@/lib/api/error-copy';
import { CLOCK_TICK, useNow } from '@/lib/hooks/use-now';
import { roleLimitSentence } from '@/features/workspaces/public';
import { NoticeThreadRow } from '../components/threads/notice-row';
import {
  useMarkAllReadMutation,
  useMarkThreadReadMutation,
  type InboxScope,
} from '../data/inbox.mutations';
import { markAllReadCut } from '../model/mark-all-read';
import {
  inboxSummaryQueryOptions,
  inboxThreadsInfiniteQueryOptions,
} from '../data/inbox.queries';

const INBOX_CAPABILITY = 'workspace:read';

function InboxHeader({
  filter,
  canMarkAll,
  marking,
  views,
  kindFilter,
  onFilter,
  onMarkAll,
}: Readonly<{
  filter: WorkspaceInboxFilter;
  canMarkAll: boolean;
  marking: boolean;
  views?: ReactNode;
  kindFilter?: ReactNode;
  onFilter: (filter: WorkspaceInboxFilter) => void;
  onMarkAll: () => void;
}>) {
  return (
    <PageHeader>
      <div className="flex flex-col gap-4">
        {/* The unread count rides on the Notices view, so Notices and
            Requests share one header and switching never moves the page. */}
        <PageHeaderTitle>Inbox</PageHeaderTitle>
        {views}
      </div>
      <PageHeaderActions>
        {kindFilter}
        <ToggleGroup
          aria-label="Show"
          value={[filter]}
          onValueChange={(values) => {
            const next: unknown = values[0];
            if (next === 'all' || next === 'unread') onFilter(next);
          }}
        >
          <ToggleGroupItem value="all">All</ToggleGroupItem>
          <ToggleGroupItem value="unread">Unread</ToggleGroupItem>
        </ToggleGroup>
        <ProgressButton
          type="button"
          variant="outline"
          size="sm"
          disabled={!canMarkAll}
          pending={marking}
          pendingLabel="Marking…"
          onClick={onMarkAll}
        >
          <CheckCheckIcon aria-hidden="true" data-icon="inline-start" />
          {/* An icon on a phone keeps the controls on one row. */}
          <span className="max-sm:sr-only">Mark all read</span>
        </ProgressButton>
      </PageHeaderActions>
    </PageHeader>
  );
}

const emptyNotices = {
  filtered: {
    title: 'No notices match these filters',
    description: 'Clear the notice type to see more notices in this view.',
  },
  unread: {
    title: 'You’re caught up',
    description: 'New unread notices appear here as they happen.',
  },
  all: {
    title: 'No notices to show',
    description:
      'Workflow failures, auto-paused workflows, connections, limits and waiting approvals appear here when they need a look.',
  },
} as const;

function InboxEmpty({
  filter,
  filteredByKind,
  onClearKind,
}: Readonly<{
  filter: WorkspaceInboxFilter;
  filteredByKind: boolean;
  onClearKind?: (() => void) | undefined;
}>) {
  const message = emptyNotices[filteredByKind ? 'filtered' : filter];
  return (
    <Empty spacing={filteredByKind ? 'flush' : 'page'}>
      {filteredByKind ? null : (
        <EmptyMedia treatment="symbol">
          {filter === 'unread' ? (
            <CheckCheckIcon aria-hidden="true" />
          ) : (
            <InboxIcon aria-hidden="true" />
          )}
        </EmptyMedia>
      )}
      <EmptyTitle>{message.title}</EmptyTitle>
      <EmptyDescription>{message.description}</EmptyDescription>
      {filteredByKind && onClearKind !== undefined ? (
        <EmptyActions>
          <Button type="button" variant="outline" onClick={onClearKind}>
            Clear notice type
          </Button>
        </EmptyActions>
      ) : null}
    </Empty>
  );
}

/** Notices loading in their own shape: a ring, a name and a thread. */
function InboxSkeleton() {
  return (
    <ul aria-hidden="true" className="flex flex-col">
      {[38, 52, 30].map((width, order) => (
        <li
          key={width}
          className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 px-3 py-4"
        >
          <span className="size-8 rounded-full border border-border" />
          <div className="flex flex-col gap-2 pt-1">
            <Skeleton className="h-3" style={{ width: `${String(width)}%` }} />
            <Skeleton
              className="h-2.5"
              style={{ width: `${String(width + 20)}%` }}
            />
            <SkeletonThread order={order} className="mt-3 w-full" />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * ADR 055: one notice per failing workflow, newest failure first, with this
 * person's own read state. Reading a notice never changes the run.
 */
export function InboxPage({
  apiClient,
  user,
  workspace,
  filter,
  onFilterChange,
  noticeKind,
  onNoticeKindChange,
  views,
}: Readonly<{
  /** Switches between notices and requests, when this person has both. */
  views?: ReactNode;
  apiClient: ApiClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
  filter: WorkspaceInboxFilter;
  onFilterChange: (filter: WorkspaceInboxFilter) => void;
  noticeKind?: WorkspaceNoticeKind;
  onNoticeKindChange?: (kind: WorkspaceNoticeKind | undefined) => void;
}>) {
  // The API serves each member's own inbox to anyone who can read the
  // workspace; the refusal below names that same capability.
  const canRead = workspace.capabilities.includes(INBOX_CAPABILITY);
  const scope = { apiClient, userId: user.id, workspaceId: workspace.id };
  const threads = useInfiniteQuery({
    ...inboxThreadsInfiniteQueryOptions({
      apiClient,
      userId: user.id,
      workspaceId: workspace.id,
      filter,
      noticeKind,
    }),
    enabled: canRead,
  });
  const summary = useQuery({
    ...inboxSummaryQueryOptions(apiClient, user.id, workspace.id),
    enabled: canRead,
  });
  const markAll = useMarkAllReadMutation(scope);

  if (!canRead)
    return (
      <UnavailablePage
        heading="Inbox"
        title="The inbox is unavailable"
        description={roleLimitSentence(
          workspace.role,
          INBOX_CAPABILITY,
          'open the inbox',
        )}
      />
    );
  if (
    threads.isError &&
    (isNotFound(threads.error) || isForbidden(threads.error))
  )
    return (
      <UnavailablePage
        heading="Inbox"
        title="The inbox is unavailable"
        description="This workspace’s inbox doesn’t exist, or you don’t have access to it."
      />
    );

  const cut = markAllReadCut({
    workspaceStatus: workspace.status,
    listedRevision: threads.data?.pages[0]?.revision,
    unreadCount: summary.data?.unreadCount,
  });

  return (
    <div className="flex flex-col gap-8">
      <InboxHeader
        filter={filter}
        canMarkAll={cut !== undefined}
        marking={markAll.isPending}
        views={views}
        kindFilter={
          onNoticeKindChange === undefined ? undefined : (
            <NoticeKindFilter kind={noticeKind} onChange={onNoticeKindChange} />
          )
        }
        onFilter={onFilterChange}
        onMarkAll={() => {
          if (cut !== undefined) markAll.mutate(cut);
        }}
      />
      <InboxThreadResults
        scope={scope}
        threads={threads}
        filter={filter}
        filteredByKind={noticeKind !== undefined}
        onClearKind={
          onNoticeKindChange === undefined
            ? undefined
            : () => {
                onNoticeKindChange(undefined);
              }
        }
        canMark={workspace.status === 'active'}
        markAllFailed={markAll.isError}
      />
    </div>
  );
}

/** Thread reads and the relative-time clock belong to the result list. */
function InboxThreadResults({
  scope,
  threads,
  filter,
  filteredByKind,
  onClearKind,
  canMark,
  markAllFailed,
}: Readonly<{
  scope: InboxScope;
  threads: UseInfiniteQueryResult<InfiniteData<WorkspaceInboxListResponse>>;
  filter: WorkspaceInboxFilter;
  filteredByKind: boolean;
  onClearKind?: (() => void) | undefined;
  /** Opening a notice still reads it, but a suspended workspace records nothing. */
  canMark: boolean;
  markAllFailed: boolean;
}>) {
  const markRead = useMarkThreadReadMutation(scope);
  const nowMs = useNow({ intervalMs: CLOCK_TICK.relativeTime });
  return (
    <>
      {markRead.isError || markAllFailed ? (
        <Notice tone="destructive">
          That couldn’t be marked read. Nothing changed; try again.
        </Notice>
      ) : null}
      <QueryView
        query={threads}
        resource="The inbox"
        loading={<InboxSkeleton />}
        isEmpty={(data) => data.pages.every((page) => page.items.length === 0)}
        empty={
          <InboxEmpty
            filter={filter}
            filteredByKind={filteredByKind}
            onClearKind={onClearKind}
          />
        }
      >
        {(data) => (
          <RowList aria-label="Notices" className="mx-0">
            {data.pages
              .flatMap((page) => page.items)
              .map((thread) => (
                <NoticeThreadRow
                  key={thread.id}
                  workspaceId={scope.workspaceId}
                  thread={thread}
                  nowMs={nowMs}
                  marking={
                    markRead.isPending &&
                    markRead.variables.threadId === thread.id
                  }
                  onRead={() => {
                    if (canMark && thread.unread)
                      markRead.mutate({
                        threadId: thread.id,
                        revision: thread.revision,
                      });
                  }}
                />
              ))}
          </RowList>
        )}
      </QueryView>
      <LoadMore
        subject="notices"
        hasNextPage={threads.hasNextPage}
        loading={threads.isFetchingNextPage}
        failed={threads.isFetchNextPageError}
        error={threads.error}
        onLoadMore={() => {
          void threads.fetchNextPage();
        }}
      />
    </>
  );
}
