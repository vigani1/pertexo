import {
  WorkflowPresenceSummary,
  WorkflowPresenceWarning,
} from '@/features/workflow-collaboration/workflow-collaboration-views.public';
import type { ReactNode } from 'react';
import {
  WorkflowHubBar,
  type WorkflowHubTab,
} from '@/features/workflows/workflows-views.public';
import {
  WorkflowPausedBanner,
  WorkflowTriggerStatus,
} from '@/features/workflow-settings/workflow-settings-views.public';
import { useWorkflowHubScope } from './scope';
import { WorkflowHubTabLayout } from './tab-layout';

/** Layout for the scrolling hub tabs: the sticky bar, then the tab page. */
export function WorkflowHubTabFrame({
  tab,
  actions,
  children,
}: Readonly<{
  tab: WorkflowHubTab;
  actions?: ReactNode;
  children: ReactNode;
}>) {
  const { apiClient, user, workspace, workflowId, workflow } =
    useWorkflowHubScope();
  return (
    <WorkflowHubTabLayout
      bar={
        <WorkflowHubBar
          workflow={workflow}
          activeTab={tab}
          slots={{
            presence: <WorkflowPresenceSummary />,
            actions,
            renderStatus: (status) => (
              <WorkflowTriggerStatus
                apiClient={apiClient}
                userId={user.id}
                workspaceId={workspace.id}
                workflowId={workflowId}
              >
                {status}
              </WorkflowTriggerStatus>
            ),
          }}
          scope={{
            apiClient,
            userId: user.id,
            workspace,
            workflowId,
          }}
        />
      }
      notices={
        <>
          <WorkflowPausedBanner
            key={`${user.id}:${workspace.id}:${workflowId}`}
            apiClient={apiClient}
            userId={user.id}
            workspace={workspace}
            workflowId={workflowId}
            workflow={workflow}
            showReadError={tab !== 'settings'}
            showResume={tab !== 'settings'}
            problemOver="page"
          />
          <WorkflowPresenceWarning />
        </>
      }
    >
      {children}
    </WorkflowHubTabLayout>
  );
}
