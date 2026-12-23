import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import type { AccessibleWorkspace, WorkflowSummary } from '@pertexo/contracts';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { describeWorkflowState } from '../model/workflow-state';

/** An endpoint needs a builder's action; it is not background activation. */
export function WorkflowActivationState({
  workspace,
  workflowId,
  workflow,
  activeTab,
  renderStatus,
}: Readonly<{
  workspace: AccessibleWorkspace;
  workflowId: string;
  workflow: WorkflowSummary | undefined;
  activeTab: string;
  renderStatus?: ((status: ReactNode) => ReactNode) | undefined;
}>) {
  const activating =
    workflow?.triggerPauseState !== 'paused' &&
    workflow?.activationStatus === 'activating' &&
    workflow.lifecycleStatus === 'active';
  if (workflow === undefined) return null;
  const needsSetup = activating && workflow.webhookSetupRequired;
  const state = describeWorkflowState(workflow);
  const word = (
    <StatusMark
      tone={state.tone}
      typography="label"
      // The glyph's box starts left of its dot; this puts the dot itself
      // under the workflow's name.
      className="sm:-ml-1.5"
      display={activeTab === 'build' ? 'compact' : 'word'}
    >
      {state.label}
    </StatusMark>
  );
  const status =
    activating && activeTab !== 'triggers' ? (
      <Link
        to="/w/$workspaceId/workflows/$workflowId/triggers"
        params={{ workspaceId: workspace.id, workflowId }}
        aria-label={
          needsSetup
            ? 'Trigger needs setup — open Triggers'
            : 'Starting — check triggers'
        }
        className="inline-link rounded-sm focus-ring"
      >
        {word}
      </Link>
    ) : (
      word
    );
  return renderStatus === undefined || workflow.lifecycleStatus === 'archived'
    ? status
    : renderStatus(status);
}
