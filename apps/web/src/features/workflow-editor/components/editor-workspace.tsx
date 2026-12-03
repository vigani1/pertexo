import {
  WorkflowTestHistory,
  type NodeTestHandle,
} from '@/features/workflow-testing/workflow-testing-views.public';
import type { WorkflowGraphContract } from '@pertexo/contracts';
import { useState, useRef, type ReactNode, type RefObject } from 'react';
import { DraftProposal } from './draft-proposal';
import type { WorkflowValidationTarget } from '@/features/workflow-publish/public';
import { useEditorStore, useEditorSession } from '../model/state/context';
import { useLastTest } from '../hooks/use-last-test';
import { LastRunContext } from '../model/canvas/last-run-context';
import { useLastRun } from '../hooks/use-last-run';
import { useCanvasFraming } from '../hooks/canvas/use-framing';
import { CanvasTopTools } from './canvas/last-run-line';
import { useWorkspacePanels } from '../hooks/use-workspace-panels';
import { AddStepLens } from './add-step/lens';
import { TestResultBar } from './chrome/test-result-bar';
import { EditorLayout } from './editor-layout';
import { WorkspaceSurface, WorkspaceOverlay } from './workspace-surfaces';
import { WorkspaceInspector } from './workspace-inspector';
import { useEditorWorkflowTests } from '../hooks/publication/use-editor-workflow-tests';

import { useCanvasOverlays } from '../hooks/use-workspace-canvas';
import { useWorkspaceChrome } from '../hooks/use-workspace-chrome';

export type EditorChrome = Readonly<{
  overflowRef: RefObject<HTMLButtonElement | null>;
  renderTestAction: (runItems: ReactNode, runPending: boolean) => ReactNode;
  renderFeedback: (feedback: ReactNode) => ReactNode;
  shortcutsOpen: boolean;
  onShortcutsOpenChange: (open: boolean) => void;
  /** The bottom issues lens, opened from the command bar's chip. */
  issuesOpen: boolean;
  issueNodeId: string | undefined;
  returnFromIssues: () => void;
  onIssuesOpenChange: (open: boolean) => void;
  onFix: (target: WorkflowValidationTarget) => void;
  openProposal: () => void;
}>;

/**
 * The editing surfaces and their interaction state: canvas, add-step lens,
 * inspector, keyboard shortcuts and small-screen panels. Every change goes
 * through the editor store or the session's guarded actions.
 */
type EditorWorkspaceProps = Readonly<{
  bar: (chrome: EditorChrome) => ReactNode;
  banner: ReactNode;
  bottomLens: (chrome: EditorChrome) => ReactNode;
}>;

export function EditorWorkspace({
  bar,
  banner,
  bottomLens,
}: EditorWorkspaceProps) {
  const { scope, catalog, editing } = useEditorSession();
  const { apiClient, userId, workspace, workflowId } = scope;
  const { definitions } = catalog;
  const { canUpdate, paused, actions, ensureSaved, effects } = editing;
  const { tests, testStatuses, revision, graph } = useEditorWorkflowTests({
    ...scope,
    paused,
    ensureSaved,
    verifyIdentity: editing.verifyIdentity,
  });
  const stepSelected = useEditorStore(
    (state) => state.selectedNodeIds.length > 0,
  );
  const testRef = useRef<NodeTestHandle>(null);
  const { navigation } = actions;
  const lastTest = useLastTest();
  const lastRun = useLastRun({ apiClient, userId, workspace, workflowId });
  const {
    chrome: workspaceChrome,
    setFeedbackTarget,
    viewNodeIssues,
  } = useWorkspaceChrome({
    tests,
    onFix: navigation.fix,
  });
  const {
    canvas: { editable, canvasRef, addStep, adding, selection, placeable },
    assistant,
    inspectorRef,
    chrome,
    openStepPanel,
    closeStepPanel,
    dismissPanel,
    changeMobilePanel,
  } = useWorkspacePanels({ testRef, chrome: workspaceChrome });
  const [proposal, setProposal] = useState<WorkflowGraphContract>();
  const overlays = useCanvasOverlays(editing.issues, effects, testStatuses, {
    lastRun,
    proposal: assistant.active ? proposal : undefined,
  });
  const framing = useCanvasFraming(canvasRef, overlays.proposal !== undefined);
  return (
    <EditorLayout
      inspectorRef={inspectorRef}
      onEscape={dismissPanel}
      addStep={
        <AddStepLens
          definitions={placeable}
          fold={addStep}
          onAdd={(choice) => {
            adding.placement.addAtCentre(choice.definition);
            navigation.setMobilePanel('none');
          }}
        />
      }
      inspector={
        <LastRunContext value={lastRun.overlay}>
          <WorkspaceInspector
            onClose={closeStepPanel}
            editable={editable && !paused}
            testing={{
              tests,
              testRef,
              lastTest,
              onTestPassed: effects.recordTestOutput,
            }}
            canvas={{ adding, selection }}
          />
        </LastRunContext>
      }
      assistant={
        <DraftProposal
          open={assistant.open}
          active={assistant.active}
          onClose={assistant.close}
          onPreview={setProposal}
          onShowStep={stepSelected ? openStepPanel : undefined}
        />
      }
      history={
        <WorkflowTestHistory
          tests={tests}
          ensureSaved={ensureSaved}
          currentRevision={revision}
          canCancelAny={workspace.capabilities.includes('run:cancel')}
        />
      }
      bottomLens={
        <>
          {bottomLens(chrome)}
          {workspaceChrome.issuesOpen ? null : (
            <TestResultBar
              test={lastTest.last}
              onViewOutput={navigation.showTestOutput}
            />
          )}
        </>
      }
      canvas={
        <WorkspaceSurface
          definitions={definitions}
          placeable={placeable}
          editable={editable && overlays.proposal === undefined}
          overlays={overlays}
          canvas={{ canvasRef, adding, selection }}
          checking={editing.checking}
          showStartPicker={!assistant.active}
          onOpenInspector={openStepPanel}
          onViewIssues={(nodeId, opener) => {
            assistant.showStep();
            viewNodeIssues(nodeId, opener);
          }}
          onAddStep={addStep.focus}
          onFit={framing.fitCanvas}
        />
      }
      overlay={
        <WorkspaceOverlay
          feedbackTarget={setFeedbackTarget}
          editable={editable}
          paused={paused}
          testing={{ tests, workspace, workflow: editing.workflow, graph }}
          selection={selection}
          adding={adding}
          definitions={placeable}
          canvasRef={canvasRef}
        />
      }
      panels={{
        editable: canUpdate,
        addStepCollapsed: addStep.collapsed,
        onOpenAddStep: addStep.focus,
        mobilePanel: navigation.mobilePanel,
        onMobilePanelChange: changeMobilePanel,
        inspectorOpen: stepSelected && !assistant.active,
        assistantOpen: assistant.active,
      }}
      header={{
        bar: bar(chrome),
        canvasTools: <CanvasTopTools lastRun={lastRun} framing={framing} />,
        banner,
      }}
    />
  );
}
