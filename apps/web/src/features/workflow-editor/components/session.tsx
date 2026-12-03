import { SaveFailureNotice } from './chrome/save-state';
import { EditorSessionProvider } from '../model/state/provider';
import type { EditorSession } from '../model/state/session';
import { Notice } from '@/components/patterns/notices/inline-notice';
import type { EditorPresenceSource } from '../model/state/presence';

import { useState, type ReactNode } from 'react';
import { IssuesLens } from '@/features/workflow-publish/workflow-publish-views.public';

import { ConflictBar } from './chrome/conflict-bar';
import { LeaveEditorDialog } from './chrome/editor-dialogs';
import { EditorPaused } from './chrome/editor-paused';
import { SessionCommandBar, SessionDialogs } from './session-controls';
import { EditorWorkspace } from './editor-workspace';
import { isStartTrigger } from '../model/step-catalog';
import { useCanvasEffects } from '../hooks/use-canvas-effects';
import { useEditorStoreApi } from '../model/state/context';
import { useEditorOwnership } from '../hooks/ownership/use-editor-ownership';
import { useEditorPublication } from '../hooks/publication/use-editor-publication';
import { useEditorActions } from '../hooks/use-editor-actions';
import { ANY_ADMINISTRATOR } from '@/features/workspaces/public';

/**
 * One authenticated editing session: identity fencing, the save pipeline,
 * server commands, automatic checks and the guards around them. Layout and
 * editing surfaces live in `EditorWorkspace`.
 */
type WorkflowEditorSessionProps = Readonly<{
  scope: EditorSession['scope'];
  catalog: EditorSession['catalog'];
  onRunAccepted: (runId: string) => void;
  onPublished?: () => void;
  triggerNotice?: ReactNode;
  headerPresence?: ReactNode;
  renderHeaderStatus?: ((status: ReactNode) => ReactNode) | undefined;
  renderEditingPresence?: (source: EditorPresenceSource) => ReactNode;
}>;

export function WorkflowEditorSession({
  scope,
  catalog,
  onRunAccepted,
  onPublished,
  triggerNotice,
  headerPresence,
  renderHeaderStatus,
  renderEditingPresence,
}: WorkflowEditorSessionProps) {
  const { apiClient, userId, workspace, workflowId } = scope;
  const { definitions, connections, connectionsAvailable } = catalog;
  const store = useEditorStoreApi();
  const { workflow, access, verification, presenceSource, save, guard } =
    useEditorOwnership({ apiClient, userId, workspace, workflowId });
  const { workspace: scopedWorkspace, canUpdate } = access;
  const { flushSave, ensureSaved } = save;
  const pauseReason = verification.pauseReason;
  const paused = pauseReason !== undefined;
  const { commandSession, publication, autoValidation, issues, draft } =
    useEditorPublication({
      scope: { apiClient, userId, workspaceId: workspace.id, workflowId },
      verification,
      ensureSaved,
      paused,
      onRunAccepted,
      onPublished,
      catalog: { definitions, connections, connectionsAvailable },
    });
  const { graph, generation, revision, saveStatus, inspectorScratch } = draft;
  const actions = useEditorActions({ store, isPaused: verification.isPaused });
  const effects = useCanvasEffects();
  const triggersAvailable = definitions.some(isStartTrigger);
  const [compareOpen, setCompareOpen] = useState(false);

  return (
    <EditorSessionProvider
      scope={{ apiClient, userId, workspace: scopedWorkspace, workflowId }}
      catalog={catalog}
      editing={{
        workflow: workflow.data,
        verifyIdentity: verification.verifyOwner,
        canUpdate,
        paused,
        issues,
        checking: publication.validationPending,
        actions,
        ensureSaved,
        flushSave,
        effects,
      }}
    >
      {renderEditingPresence?.(presenceSource)}
      {pauseReason === undefined ? null : (
        <EditorPaused
          reason={pauseReason}
          verifying={verification.verificationPending}
          workspaceId={workspace.id}
          onVerify={() => void verification.verifyOriginalAccount()}
        />
      )}
      <div hidden={paused} inert={paused}>
        <EditorWorkspace
          bar={(chrome) => (
            <SessionCommandBar
              header={{
                onReviewConflict: () => {
                  setCompareOpen(true);
                },
                headerPresence,
                renderHeaderStatus,
              }}
              publication={{
                commandSession,
                graph,
                generation,
                revision,
                saveStatus,
                inspectorScratch,
                triggersAvailable,
              }}
              chrome={chrome}
            />
          )}
          bottomLens={(chrome) =>
            paused ? null : (
              <IssuesLens
                onReturnFocus={chrome.returnFromIssues}
                workspaceId={workspace.id}
                open={chrome.issuesOpen}
                state={
                  chrome.issueNodeId === undefined ||
                  issues.groups === undefined
                    ? issues
                    : {
                        ...issues,
                        groups: issues.groups.filter(
                          (group) => group.nodeId === chrome.issueNodeId,
                        ),
                      }
                }
                graph={graph}
                triggersAvailable={triggersAvailable}
                onOpenChange={chrome.onIssuesOpenChange}
                onCheckAgain={autoValidation.checkNow}
                onFix={chrome.onFix}
              />
            )
          }
          banner={
            <>
              <SaveFailureNotice />
              {!canUpdate ? (
                <Notice>
                  {`View-only access. Ask a workspace ${ANY_ADMINISTRATOR} for access to edit, publish or test this draft.`}
                </Notice>
              ) : null}
              {triggerNotice}
              <ConflictBar
                onCompare={() => {
                  setCompareOpen(true);
                }}
              />
            </>
          }
        />
        <SessionDialogs
          comparison={{ open: compareOpen, onOpenChange: setCompareOpen }}
          actions={actions}
          paused={paused}
        />
      </div>
      <LeaveEditorDialog
        blocker={guard.blocker}
        reason={guard.reason}
        saving={guard.saving}
        onSaveAndLeave={() => void guard.saveAndLeave()}
      />
    </EditorSessionProvider>
  );
}
