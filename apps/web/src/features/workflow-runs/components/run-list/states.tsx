import { ActivityIcon, LockIcon, SearchXIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AccessibleWorkspace } from '@pertexo/contracts';
import { roleLimitSentence } from '@/features/workspaces/public';
import { Link } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { Skeleton } from '@/components/ui/skeleton';

/** Spooling rows in the list's own shape while the first page loads. */
export function RunListSkeleton() {
  return (
    <div role="status" aria-label="Loading runs" className="flex flex-col">
      <Skeleton className="mb-4 h-7 w-24" />
      {Array.from({ length: 7 }, (_, index) => (
        <div
          key={index}
          className="grid grid-cols-[6rem_minmax(0,1fr)_6rem] items-center gap-4 border-t border-border py-4"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="h-3" />
        </div>
      ))}
    </div>
  );
}

export function NoMatchingRuns({
  onClearFilters,
  partial,
}: Readonly<{ onClearFilters: () => void; partial: boolean }>) {
  return (
    <Empty>
      <EmptyMedia>
        <SearchXIcon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>No runs match these filters</EmptyTitle>
      <EmptyDescription>
        {partial
          ? 'The trigger filter checks loaded runs. Load more runs or clear the filters.'
          : 'Try a wider time range or clear the filters to see more runs.'}
      </EmptyDescription>
      <EmptyActions>
        <Button type="button" variant="outline" onClick={onClearFilters}>
          Clear filters
        </Button>
      </EmptyActions>
    </Empty>
  );
}

export function NoRunsYet({
  workspaceId,
  canReadWorkflows,
}: Readonly<{ workspaceId: string; canReadWorkflows: boolean }>) {
  return (
    <IllustratedRunEmpty
      title="No runs yet"
      description={
        <>
          Runs show up here once a published workflow runs, from one of its
          triggers or from Run in its editor.
        </>
      }
    >
      {canReadWorkflows ? (
        <>
          <Link
            to="/w/$workspaceId/workflows"
            params={{ workspaceId }}
            className={buttonVariants({ variant: 'primary' })}
          >
            Go to workflows
          </Link>
        </>
      ) : null}
    </IllustratedRunEmpty>
  );
}

/** A workflow that hasn't run: the way on is its editor, not the list. */
export function NoWorkflowRunsYet({
  workspaceId,
  workflowId,
}: Readonly<{ workspaceId: string; workflowId: string }>) {
  return (
    <IllustratedRunEmpty
      title="No runs yet"
      description={
        <>
          This workflow’s runs show up here once it’s published and runs, from
          one of its triggers or from Run in Build.
        </>
      }
    >
      <Link
        to="/w/$workspaceId/workflows/$workflowId"
        params={{ workspaceId, workflowId }}
        className={buttonVariants({ variant: 'primary' })}
      >
        Open Build
      </Link>
    </IllustratedRunEmpty>
  );
}

function IllustratedRunEmpty({
  title,
  description,
  children,
}: Readonly<{ title: string; description: ReactNode; children: ReactNode }>) {
  return (
    <Empty>
      <EmptyMedia>
        <ActivityIcon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{description}</EmptyDescription>
      {children == null || children === false ? null : (
        <EmptyActions>{children}</EmptyActions>
      )}
    </Empty>
  );
}

/** A 404 for the collection: the workspace's runs aren't visible to us. */
export function RunsUnavailable() {
  return (
    <Empty>
      <EmptyMedia>
        <LockIcon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>Runs aren’t available here</EmptyTitle>
      <EmptyDescription>
        This workspace’s runs may not exist any more, or your account may no
        longer have access to them.
      </EmptyDescription>
    </Empty>
  );
}

/** No `run:read`: the page explains instead of showing empty lists. */
type WorkspaceRole = AccessibleWorkspace['role'];

export function RunsForbidden({ role }: Readonly<{ role: WorkspaceRole }>) {
  return (
    <Empty>
      <EmptyMedia>
        <LockIcon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>Runs aren’t available for your role</EmptyTitle>
      <EmptyDescription>
        {roleLimitSentence(role, 'run:read', 'see workflow runs')}
      </EmptyDescription>
    </Empty>
  );
}
