import type { AccessibleWorkspace, WorkflowSummary } from '@pertexo/contracts';
import type { ReactNode } from 'react';
import { RowList } from '@/components/patterns/lists/row';
import { LoadMore } from '@/components/patterns/lists/load-more';
import { Skeleton, SkeletonThread } from '@/components/ui/skeleton';
import { cn } from '@/lib/class-names';
import { PatternGlyphPlaceholder } from '../pattern-glyph';
import { FAILURE_STRIP_DAYS } from '../../model/run-strip';
import { WorkflowRow } from './workflow-row';
import { WORKFLOW_ROW_COLUMNS } from '../../model/list-columns';
import type { WorkflowRowActions } from './workflow-row-actions';

const SKELETON_WIDTHS = [62, 44, 78, 36, 58, 70] as const;

/**
 * Rows in the list's own shape, room for the selection bead included, so
 * nothing moves when they arrive; waits 150 ms so fast loads never flash.
 */
export function WorkflowRowsSkeleton({
  selectable,
}: Readonly<{ selectable: boolean }>) {
  return (
    <div
      role="status"
      aria-label="Loading workflows"
      className={cn(
        'flex flex-col motion-safe:animate-[rise_0.3s_var(--ease-unspool)_150ms_backwards]',
        selectable && '[--row-select:1.5rem]',
      )}
    >
      {SKELETON_WIDTHS.map((width, order) => (
        <div
          key={width}
          className={`grid ${WORKFLOW_ROW_COLUMNS} items-center gap-x-4 border-t border-border px-3 py-4 first:border-t-0`}
        >
          <span className="flex items-center gap-2">
            {selectable ? (
              <span className="size-4 shrink-0 rounded-full border border-border" />
            ) : null}
            <PatternGlyphPlaceholder state="loading" />
          </span>
          <div className="flex flex-col gap-2">
            <Skeleton
              className="h-3"
              style={{ width: `${String(width / 2)}%` }}
            />
            <SkeletonThread
              order={order}
              style={{ width: `${String(width)}%` }}
            />
          </div>
          <Skeleton className="hidden h-2.5 w-8 lg:block" />
          <SkeletonThread order={order + 2} className="hidden lg:block" />
          <span />
        </div>
      ))}
    </div>
  );
}

export function WorkflowRows({
  workspace,
  workflows,
  actions,
  rowSelection,
  rowSelected,
  rowTags,
  rowMenu,
}: Readonly<{
  workspace: AccessibleWorkspace;
  workflows: readonly WorkflowSummary[];
  actions: WorkflowRowActions;
  rowMenu?: (workflowId: string, runnable: boolean) => ReactNode;
  rowSelection?: (workflowId: string) => ReactNode;
  rowSelected?: (workflowId: string) => boolean;
  rowTags?: (workflowId: string) => ReactNode;
}>) {
  return (
    // A bead (1rem) and its gap (0.5rem) before each thread when rows can be
    // selected; the header moves with them.
    <div
      className={
        rowSelection === undefined ? undefined : '[--row-select:1.5rem]'
      }
    >
      <div
        aria-hidden="true"
        className={`hidden ${WORKFLOW_ROW_COLUMNS} gap-x-3 px-3 pb-2 font-mono text-caption text-subtle-foreground lg:grid`}
      >
        <span />
        <span>Workflow</span>
        <span>Triggers</span>
        <span>
          {workspace.capabilities.includes('run:read')
            ? `Last ${String(FAILURE_STRIP_DAYS)} days`
            : ''}
        </span>
        <span />
      </div>
      <RowList aria-label="Workflows" className="mx-0">
        {workflows.map((workflow) => (
          <WorkflowRow
            key={workflow.id}
            workspace={workspace}
            workflow={workflow}
            actions={actions}
            {...(rowMenu === undefined ? {} : { rowMenu })}
            selectionControl={rowSelection?.(workflow.id)}
            selected={rowSelected?.(workflow.id) ?? false}
            tags={rowTags?.(workflow.id)}
          />
        ))}
      </RowList>
    </div>
  );
}

/**
 * Loading more pages, plus an honest note on what the filter can see: only
 * the workflows loaded so far.
 */
export function WorkflowListFooter({
  hasNextPage,
  loadingNextPage,
  nextPageError,
  publicationFiltered,
  onLoadMore,
}: Readonly<{
  hasNextPage: boolean;
  loadingNextPage: boolean;
  nextPageError: boolean;
  publicationFiltered: boolean;
  onLoadMore: () => void;
}>) {
  return (
    <div className="flex flex-col items-center gap-3 pt-2 text-center">
      <LoadMore
        subject="workflows"
        hasNextPage={hasNextPage}
        loading={loadingNextPage}
        failed={nextPageError}
        onLoadMore={onLoadMore}
      />
      {publicationFiltered && hasNextPage ? (
        <p className="text-xs text-subtle-foreground">
          Load more workflows to check the rest for this publication status.
        </p>
      ) : null}
    </div>
  );
}
