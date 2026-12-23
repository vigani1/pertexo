import {
  Empty,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { MessageSquareIcon } from 'lucide-react';
import { Row, RowList } from '@/components/patterns/lists/row';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { WorkflowCommentListQuery } from '@pertexo/contracts';
import { LoadMore } from '@/components/patterns/lists/load-more';
import { formatCount } from '@/lib/format/count';
import { QueryView } from '@/components/patterns/states/query-view';
import { StatusMark } from '@/components/patterns/status/status-mark';
import type { CollaborationScope } from '../data/collaboration.api';
import { threadsQuery } from '../data/collaboration.queries';
export function DiscussionThreads({
  scope,
  filter,
  steps,
  onOpen,
}: {
  scope: CollaborationScope;
  filter: Pick<WorkflowCommentListQuery, 'status' | 'scope' | 'stepId'>;
  steps: readonly { id: string; label: string }[];
  onOpen: (threadId: string) => void;
}) {
  const query = useInfiniteQuery(threadsQuery(scope, filter));
  return (
    <>
      <QueryView
        query={query}
        resource="Discussions"
        isEmpty={(data) => data.pages.every((page) => page.items.length === 0)}
        empty={
          <Empty>
            <EmptyMedia>
              <MessageSquareIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>No discussions here</EmptyTitle>
            <EmptyDescription>
              Start one when you have something to share about this workflow.
            </EmptyDescription>
          </Empty>
        }
      >
        {(data) => (
          <RowList>
            {data.pages
              .flatMap((page) => page.items)
              .map((thread) => (
                <Row key={thread.id} frame="bare" lift="none" transition="none">
                  <button
                    type="button"
                    className="flex w-full items-start gap-3 rounded-lg px-3.5 py-4 text-left transition-colors hover:bg-select focus-ring motion-reduce:transition-none"
                    onClick={() => {
                      onOpen(thread.id);
                    }}
                  >
                    <StatusMark
                      display="mark"
                      className="mt-0.5"
                      tone={
                        thread.status === 'resolved' ? 'success' : 'neutral'
                      }
                    />
                    <span className="min-w-0">
                      <strong className="block text-sm">
                        {thread.stepId === null
                          ? 'Workflow'
                          : (steps.find((step) => step.id === thread.stepId)
                              ?.label ??
                            thread.stepLabel ??
                            'Removed step')}
                      </strong>
                      <span className="mt-1 line-clamp-2 block wrap-anywhere text-sm text-muted-foreground">
                        {thread.preview}
                      </span>
                      <span className="mt-2 block text-xs text-muted-foreground">
                        {formatCount(thread.commentCount, 'comment')} ·{' '}
                        {thread.status}
                      </span>
                    </span>
                  </button>
                </Row>
              ))}
          </RowList>
        )}
      </QueryView>
      <LoadMore
        subject="discussions"
        label="More discussions"
        hasNextPage={query.hasNextPage}
        loading={query.isFetchingNextPage}
        failed={query.isFetchNextPageError}
        error={query.error}
        onLoadMore={() => void query.fetchNextPage()}
      />
    </>
  );
}
