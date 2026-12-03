import { useQuery } from '@tanstack/react-query';
import { stepSamplesQueryOptions } from '@/features/workflow-testing/public';
import type { ComponentProps, RefObject } from 'react';
import type { NodeDefinitionCatalogItem } from '@pertexo/contracts';
import { WorkflowTestDialog } from '@/features/workflow-testing/workflow-testing-views.public';
import { QuickAddLens } from './add-step/quick-lens';
import { SelectionToolbar } from './canvas/selection-toolbar';
import { StartPicker } from './canvas/start-picker';
import { ValidationSweep } from './canvas/validation-sweep';
import { WorkflowCanvas } from './canvas/workflow-canvas';
import { useEditorSession } from '../model/state/context';
import type { useCanvasEditing } from '../hooks/use-workspace-canvas';

type CanvasEditing = ReturnType<typeof useCanvasEditing>;
type SurfaceProps = Readonly<{
  definitions: readonly NodeDefinitionCatalogItem[];
  placeable: readonly NodeDefinitionCatalogItem[];
  editable: boolean;
  overlays: ComponentProps<typeof WorkflowCanvas>['overlays'];
  canvas: Pick<CanvasEditing, 'canvasRef' | 'adding' | 'selection'>;
  checking: boolean;
  showStartPicker: boolean;
  onOpenInspector: () => void;
  onViewIssues: (nodeId: string, opener: HTMLButtonElement) => void;
  onAddStep: () => void;
  onFit: () => void;
}>;
export function WorkspaceSurface({
  definitions,
  placeable,
  editable,
  overlays,
  canvas,
  checking,
  showStartPicker,
  onOpenInspector,
  onViewIssues,
  onAddStep,
  onFit,
}: SurfaceProps) {
  const { canvasRef, adding, selection } = canvas;
  const { scope, editing } = useEditorSession();
  // Sample marks on steps need runs to be readable, and a paused editor
  // reads nothing new.
  const samples = useQuery({
    ...stepSamplesQueryOptions({
      apiClient: scope.apiClient,
      userId: scope.userId,
      workspaceId: scope.workspace.id,
      workflowId: scope.workflowId,
    }),
    enabled:
      !editing.paused && scope.workspace.capabilities.includes('run:read'),
  });
  return (
    <WorkflowCanvas
      definitions={definitions}
      editable={editable}
      overlays={overlays}
      samples={samples.isError ? undefined : samples.data?.items}
      containerRef={canvasRef}
      onFit={onFit}
      actions={{
        onSelectNodes: selection.selectNodes,
        onInsertIntoLink: adding.insertIntoLink,
        onRemoveEdge: selection.removeEdge,
        onViewIssues,
        onDropStep: adding.placement.addAt,
        onPortDrop: adding.quickAdd.openAtDrop,
        onAddToBody: adding.addToBody,
        onOpenStep: () => {
          // The first tap already selected it; this only brings its panel
          // up where panels fold away, and leaves the tab as it was.
          onOpenInspector();
        },
        onAddStep,
      }}
    >
      {showStartPicker ? (
        <StartPicker
          definitions={placeable}
          editable={editable}
          onPick={adding.placement.addAtCentre}
        />
      ) : null}
      <ValidationSweep active={checking} />
    </WorkflowCanvas>
  );
}
type OverlayProps = Readonly<{
  feedbackTarget: (target: HTMLDivElement | null) => void;
  editable: boolean;
  paused: boolean;
  testing: ComponentProps<typeof WorkflowTestDialog>;
  selection: CanvasEditing['selection'];
  adding: CanvasEditing['adding'];
  definitions: readonly NodeDefinitionCatalogItem[];
  canvasRef: RefObject<HTMLDivElement | null>;
}>;
export function WorkspaceOverlay({
  feedbackTarget: setFeedbackTarget,
  editable,
  paused,
  testing,
  selection,
  adding,
  definitions: placeable,
  canvasRef,
}: OverlayProps) {
  const { tests, workspace, workflow, graph } = testing;
  const { quickAdd } = adding;
  return (
    <>
      <div
        ref={setFeedbackTarget}
        className="pointer-events-none absolute inset-0 z-40"
      />
      {paused || !tests.open ? null : (
        <WorkflowTestDialog
          tests={tests}
          workspace={workspace}
          workflow={workflow}
          graph={graph}
        />
      )}
      <SelectionToolbar
        editable={editable}
        onDuplicate={selection.duplicateSelection}
        onDelete={selection.deleteSelection}
      />
      <QuickAddLens
        // It renders in a portal, outside the workspace a pause makes inert.
        request={editable && !paused ? quickAdd.request : undefined}
        definitions={placeable}
        fallbackFocus={canvasRef}
        onPortChange={quickAdd.choosePort}
        onChoose={quickAdd.choose}
        onClose={quickAdd.close}
      />
    </>
  );
}
