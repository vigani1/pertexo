import { useQueryClient } from '@tanstack/react-query';
import { useRouteContext, useRouterState } from '@tanstack/react-router';
import {
  WorkflowHubBar,
  type WorkflowHubTab,
} from '@/features/workflows/workflows-views.public';
import { cachedWorkflowSummary } from '@/features/workflows/workflows-queries.public';
import { WorkflowHubTabLayout } from '../../workflow/hub/tab-layout';

import { PagePending } from './pending';

/** The hub tab a workflow path opens, from its last segment. */
function hubTabOf(pathname: string): WorkflowHubTab {
  const tab = /\/workflows\/[^/]+\/([a-z]+)\/?$/u.exec(pathname)?.[1];
  const hasWorkflowSubpage =
    tab === 'runs' ||
    tab === 'triggers' ||
    tab === 'versions' ||
    tab === 'settings';
  return hasWorkflowSubpage ? tab : 'build';
}

/**
 * A workflow hub page loading. The real bar renders at once, with its tabs
 * and the name when a list already showed it, so it stays put when the page
 * lands; under it Build waits on the canvas and the other tabs on a page
 * skeleton inside the hub's own margins.
 */
export function WorkflowHubPending() {
  const { apiClient, user, workspace, workflowId } = useRouteContext({
    from: '/w/$workspaceId/workflows/$workflowId',
  });
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const queryClient = useQueryClient();
  const tab = hubTabOf(pathname);
  // The bar is a picture of what's coming: inert, so nothing can be started
  // in it (a rename) that the arriving page would then throw away.
  const bar =
    workflowId === null ? null : (
      <div inert aria-hidden="true">
        <WorkflowHubBar
          workflow={cachedWorkflowSummary(
            queryClient,
            user.id,
            workspace.id,
            workflowId,
          )}
          activeTab={tab}
          scope={{
            apiClient,
            userId: user.id,
            workspace,
            workflowId,
          }}
        />
      </div>
    );
  if (tab === 'build')
    return (
      <div
        role="status"
        aria-label="Loading the canvas"
        className="flex h-[calc(100svh-5rem)] flex-col md:h-svh"
      >
        <div className="px-3 pt-3">{bar}</div>
        <div className="editor-weave m-3 min-h-0 flex-1 rounded-2xl border border-border/80" />
      </div>
    );
  return (
    <div className="[--skeleton-wait:0ms]">
      <WorkflowHubTabLayout bar={bar}>
        <PagePending />
      </WorkflowHubTabLayout>
    </div>
  );
}
