import { useNavigate, useSearch } from '@tanstack/react-router';
import { WorkflowListPage } from '@/features/workflows/pages/workflow-list';
import { useWorkspaceScope } from '../workspace/shell/use-workspace-scope';

export function WorkflowListRoute() {
  const { apiClient, user, workspace } = useWorkspaceScope();
  const search = useSearch({ from: '/w/$workspaceId/shell/workflows' });
  const navigate = useNavigate({ from: '/w/$workspaceId/workflows' });
  return (
    <WorkflowListPage
      apiClient={apiClient}
      user={user}
      workspace={workspace}
      search={search}
      onSearchChange={(next) => {
        const replacesCurrentSearch =
          typeof next === 'function' ||
          !(next.create ?? false) ||
          (search.create ?? false);
        return navigate({
          to: '/w/$workspaceId/workflows',
          params: { workspaceId: workspace.id },
          search: next,
          resetScroll: false,
          // Opening the lens is a step Back can undo; filters just replace.
          replace: replacesCurrentSearch,
        });
      }}
      onCreated={(workflowId, guided = false) => {
        void navigate({
          to: '/w/$workspaceId/workflows/$workflowId',
          params: { workspaceId: workspace.id, workflowId },
          search: guided ? { guide: 'first-run' } : {},
        });
      }}
      onRunStarted={(runId) => {
        void navigate({
          to: '/w/$workspaceId/runs/$runId',
          params: { workspaceId: workspace.id, runId },
        });
      }}
    />
  );
}
