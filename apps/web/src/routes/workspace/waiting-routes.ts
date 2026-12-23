// What waits for a person: the Inbox's notices, and requests to answer.
import {
  createRoute,
  redirect,
  type SearchSchemaInput,
} from '@tanstack/react-router';
import type {
  AccessibleWorkspace,
  UserProfileResponse,
} from '@pertexo/contracts';
import type { QueryClient } from '@tanstack/react-query';
import { lazyRoute } from '@/components/patterns/app-update/lazy';
import { parseInboxSearch } from '@/features/inbox/inbox-routing.public';
import { parseTaskSearch } from '@/features/pending-tasks/pending-tasks-routing.public';
import type { ApiClient } from '@/lib/api/client';
import { settlePrefetches } from '../root/route-context';
import { workspaceShellRoute } from './routes';
import { warmWorkspacePage, workspacePage } from './workspace-page';

/**
 * The Inbox opens on what waits: approvals first, or notices when only they
 * are unread, so its unread count never leads to an empty page.
 */
async function onlyNoticesWait({
  apiClient,
  queryClient,
  user,
  workspace,
}: Readonly<{
  apiClient: ApiClient;
  queryClient: QueryClient;
  user: UserProfileResponse;
  workspace: AccessibleWorkspace;
}>): Promise<boolean> {
  if (!workspace.capabilities.includes('workspace:read')) return false;
  const [{ inboxSummaryQueryOptions }, { tasksQueryOptions }] =
    await Promise.all([
      import('@/features/inbox/inbox-queries.public'),
      import('@/features/pending-tasks/pending-tasks-queries.public'),
    ]);
  const [summary, approvals] = await Promise.allSettled([
    queryClient.query(
      inboxSummaryQueryOptions(apiClient, user.id, workspace.id),
    ),
    queryClient.infiniteQuery(
      tasksQueryOptions(
        { apiClient, userId: user.id, workspaceId: workspace.id },
        { kind: 'approval', view: 'mine', status: 'pending' },
      ),
    ),
  ]);
  // A failed read shows its error on the approvals page.
  if (summary.status === 'rejected' || approvals.status === 'rejected')
    return false;
  return (
    summary.value.unreadCount > 0 &&
    approvals.value.pages[0]?.pendingCount === 0
  );
}

/** ADR 055: the person's failure notices for this workspace. */
export const inboxRoute = createRoute({
  getParentRoute: () => workspaceShellRoute,
  path: 'inbox',
  ...workspacePage('Inbox'),
  validateSearch: (search) => parseInboxSearch(search),
  loaderDeps: ({ search }) => ({
    filter: search.filter,
    noticeKind: search.noticeKind,
  }),
  loader: async ({ context, deps, params }) => {
    if (
      deps.filter === undefined &&
      deps.noticeKind === undefined &&
      context.workspace.capabilities.includes('run:read')
    ) {
      if (await onlyNoticesWait(context))
        redirect({
          to: '/w/$workspaceId/inbox',
          params,
          search: { filter: 'all' },
          throw: true,
        });
      redirect({
        to: '/w/$workspaceId/requests',
        params,
        search: { kind: 'approval', view: 'mine', status: 'pending' },
        throw: true,
      });
    }
    return warmWorkspacePage(context, 'workspace:read', async () => {
      const { inboxSummaryQueryOptions, inboxThreadsInfiniteQueryOptions } =
        await import('@/features/inbox/inbox-queries.public');

      const { apiClient, queryClient, user, workspace } = context;

      return [
        queryClient.infiniteQuery(
          inboxThreadsInfiniteQueryOptions({
            apiClient,
            userId: user.id,
            workspaceId: workspace.id,
            filter: deps.filter ?? 'all',
            noticeKind: deps.noticeKind,
          }),
        ),
        queryClient.query(
          inboxSummaryQueryOptions(apiClient, user.id, workspace.id),
        ),
      ];
    });
  },

  component: lazyRoute(() => import('./inbox'), 'InboxRoute'),
});

export const approvalsRoute = createRoute({
  getParentRoute: () => workspaceShellRoute,
  path: 'approvals',
  ...workspacePage('Approvals'),
  validateSearch: (search) => parseTaskSearch(search, 'approval'),

  beforeLoad: ({ params, search }) => {
    redirect({
      to: '/w/$workspaceId/requests',
      params,
      search,
      replace: true,
      throw: true,
    });
  },
});

export const approvalDetailRoute = createRoute({
  getParentRoute: () => workspaceShellRoute,
  path: 'approvals/$taskId',
  staticData: { crumb: 'Approval' },
  beforeLoad: ({ params }) => {
    redirect({
      throw: true,
      to: '/w/$workspaceId/requests/$taskId',
      params,
      search: { kind: 'approval', view: 'mine', status: 'pending' },
      replace: true,
    });
  },
});

export const requestsRoute = createRoute({
  getParentRoute: () => workspaceShellRoute,
  path: 'requests',
  ...workspacePage('Requests'),
  // Keep the filters with the list when a request is open.
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput) =>
    parseTaskSearch(search),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps, cause }) => {
    if (cause !== 'stay') return;
    const { apiClient, queryClient, user, workspace } = context;
    const { tasksQueryOptions } =
      await import('@/features/pending-tasks/pending-tasks-queries.public');
    await settlePrefetches(context, [
      queryClient.infiniteQuery(
        tasksQueryOptions(
          { apiClient, userId: user.id, workspaceId: workspace.id },
          deps,
        ),
      ),
    ]);
  },
  component: lazyRoute(() => import('./requests/list'), 'RequestsRoute'),
});

export const requestDetailRoute = createRoute({
  getParentRoute: () => requestsRoute,
  path: '$taskId',
  ...workspacePage('Request'),
  loader: async ({ context, params }) => {
    const { apiClient, queryClient, user, workspace } = context;
    const { taskQueryOptions } =
      await import('@/features/pending-tasks/pending-tasks-queries.public');
    await settlePrefetches(context, [
      queryClient.query(
        taskQueryOptions(
          { apiClient, userId: user.id, workspaceId: workspace.id },
          params.taskId,
        ),
      ),
    ]);
  },
  component: lazyRoute(() => import('./requests/detail'), 'RequestDetailRoute'),
});
