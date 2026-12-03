import { CANVAS_MIN_ZOOM } from '../../model/canvas/framing';
import { CanvasNote } from './notes/card';
import { useNoteProjection } from '../../hooks/canvas/use-notes-projection';
import {
  isNoteFlowId,
  type CanvasFlowNode,
} from './notes/canvas-note-identity';
import '@xyflow/react/style.css';
import {
  ReactFlow,
  useReactFlow,
  type EdgeChangeset,
  type NodeChangeset,
  type NodeMouseHandler,
} from '@xyflow/react';
import {
  useCallback,
  useEffect,
  useMemo,
  type DragEvent,
  type ReactNode,
  type RefObject,
  useRef,
} from 'react';
import type {
  StepSampleMetadata,
  NodeDefinitionCatalogItem,
} from '@pertexo/contracts';
import type { WorkflowFlowEdge } from '../../model/graph/adapter';
import type { PortDropLocation } from '../../model/quick-add';
import type { PortRef } from '../../model/graph/workflow-graph-commands';
import { useEditorStoreApi } from '../../model/state/context';
import { STEP_DRAG_TYPE } from '../../model/step-catalog';
import { CanvasActionsContext } from '../../model/canvas/actions-context';
import { CanvasZoomLens } from './zoom-lens';
import { CanvasToolbar } from './canvas-toolbar';
import { LaneBands } from './lane-bands';
import { ForEachNodeCard } from './cards/for-each';
import { WorkflowEdge } from './workflow-edge';
import { WorkflowNodeCard } from './cards/node';
import { stepCardLabel } from './cards/style';
import type { Position } from '../../hooks/canvas/use-canvas-projection';
import type { CanvasOverlays } from '../../hooks/canvas/use-canvas-projection';
import { useCanvasProjection } from '../../hooks/canvas/use-canvas-projection';
import { useLinkGestures } from '../../hooks/canvas/use-link-gestures';

// Module-level so React Flow never sees new node types between renders.
const nodeTypes = Object.freeze({
  note: CanvasNote,
  workflow: WorkflowNodeCard,
  forEach: ForEachNodeCard,
});

const edgeTypes = Object.freeze({ workflow: WorkflowEdge });

const multiSelectionKeys = ['Meta', 'Control', 'Shift'];

// Two taps on one step within this long open it.
const DOUBLE_TAP_MS = 350;

/**
 * The workflow drawn on the weave. Gestures become editor commands: drags
 * move steps as one change when they end, selection goes through the
 * editor's guard, ⌫ is handled by the editor rather than React Flow, and a
 * link dropped on empty canvas (or an empty part of a For each body)
 * asks which step to add there. For each bodies are edited in place: their
 * steps are the container's children, and links never cross a body's
 * edge.
 */
type WorkflowCanvasProps = Readonly<{
  definitions: readonly NodeDefinitionCatalogItem[];
  editable: boolean;
  overlays: CanvasOverlays;
  samples?: readonly StepSampleMetadata[] | undefined;
  containerRef: RefObject<HTMLDivElement | null>;
  onFit: () => void;
  children?: ReactNode;
  actions: Readonly<{
    onSelectNodes: (nodeIds: readonly string[]) => void;
    onInsertIntoLink: (edgeId: string, opener: HTMLElement) => void;
    onRemoveEdge: (edgeId: string) => void;
    onViewIssues: (nodeId: string, opener: HTMLButtonElement) => void;
    onDropStep: (identity: string, position: Position) => void;
    onPortDrop: (from: PortRef, drop: PortDropLocation) => void;
    onAddToBody: (loopId: string, opener: HTMLElement) => void;
    /** A step was double-clicked or double-tapped: show it in its panel. */
    onOpenStep: (nodeId: string) => void;
    /** Opens the add-step search, as / does. */
    onAddStep: () => void;
  }>;
}>;

export function WorkflowCanvas(props: WorkflowCanvasProps) {
  const {
    onNodeClick,
    containerRef,
    editable,
    onDrop,
    actions,
    canvasNodes,
    projection,
    onCanvasNodesChange,
    onEdgesChange,
    linkGestures,
    children,
  } = useCanvasInteraction(props);
  return (
    <div
      ref={containerRef}
      data-workflow-canvas
      tabIndex={0}
      aria-label="Workflow canvas"
      role="region"
      className="editor-weave absolute inset-x-1.5 inset-y-2 overflow-clip rounded-2xl border border-border -outline-offset-2"
      onKeyDown={(event) => {
        if (event.defaultPrevented || !(event.target instanceof HTMLElement))
          return;
        // React Flow blurs a step on Escape, which would leave focus on the
        // page; keep it on the canvas, as a click on empty canvas does.
        if (
          event.key === 'Escape' &&
          event.target.classList.contains('react-flow__node')
        )
          event.currentTarget.focus({ preventScroll: true });
      }}
      onDragOver={(event) => {
        if (!editable || !event.dataTransfer.types.includes(STEP_DRAG_TYPE))
          return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'copy';
      }}
      onDrop={onDrop}
    >
      <CanvasActionsContext value={actions}>
        <ReactFlow<CanvasFlowNode, WorkflowFlowEdge>
          nodes={canvasNodes}
          edges={projection.edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onCanvasNodesChange}
          onEdgesChange={onEdgesChange}
          isValidConnection={linkGestures.isValidConnection}
          onConnect={linkGestures.onConnect}
          onConnectEnd={linkGestures.onConnectEnd}
          onNodeClick={onNodeClick}
          onPaneClick={(event) => {
            event.currentTarget
              .closest<HTMLElement>('[data-workflow-canvas]')
              ?.focus();
          }}
          minZoom={CANVAS_MIN_ZOOM}
          maxZoom={1.8}
          deleteKeyCode={null}
          multiSelectionKeyCode={multiSelectionKeys}
          selectionKeyCode="Shift"
          nodesDraggable={editable}
          nodesConnectable={editable}
          elevateEdgesOnSelect={false}
          proOptions={{ hideAttribution: true }}
          // Clipping prevents the browser from scrolling a focused step
          // into view while React Flow is positioning it.
          className="!overflow-clip !bg-transparent workflow-canvas-colors"
        >
          <LaneBands proposal={props.overlays.proposal} />
          <CanvasZoomLens editable={editable} onFit={props.onFit} />
          <CanvasToolbar
            editable={editable}
            containerRef={containerRef}
            onAddStep={props.actions.onAddStep}
            onFit={props.onFit}
          />
        </ReactFlow>
      </CanvasActionsContext>
      {children}
    </div>
  );
}

function useCanvasInteraction({
  definitions,
  editable,
  overlays,
  samples,
  containerRef,
  children,
  actions: commands,
}: WorkflowCanvasProps) {
  const {
    onSelectNodes,
    onRemoveEdge,
    onDropStep,
    onPortDrop,
    onAddToBody,
    onInsertIntoLink,
    onViewIssues,
    onOpenStep,
  } = commands;

  // Timed by hand: a phone's double tap doesn't reliably fire dblclick.
  const lastTap = useRef<Readonly<{ id: string; at: number }>>(undefined);
  useEffect(() => {
    // A tap on a panel or its dismiss layer ends the step's tap sequence.
    function endTapSequence(event: MouseEvent) {
      const step =
        event.target instanceof Element
          ? event.target.closest('.react-flow__node')
          : null;
      if (!containerRef.current?.contains(step)) lastTap.current = undefined;
    }
    document.addEventListener('click', endTapSequence, true);
    return () => {
      document.removeEventListener('click', endTapSequence, true);
    };
  }, [containerRef]);
  const store = useEditorStoreApi();
  const { screenToFlowPosition } = useReactFlow();
  const { projection, onNodesChange } = useCanvasProjection({
    definitions,
    overlays,
    samples,
    editable,
    onSelectNodes,
  });

  const { nodes: noteNodes, onChanges: onNoteChanges } = useNoteProjection({
    editable,
  });
  // React Flow's focusable wrapper takes the card's name, or a screen
  // reader landing on a step hears only "node".
  const canvasNodes = useMemo(
    () => [
      ...noteNodes,
      ...projection.nodes.map((node) => ({
        ...node,
        ariaLabel: stepCardLabel(node),
      })),
    ],
    [noteNodes, projection.nodes],
  );
  const onCanvasNodesChange = useCallback(
    (changes: NodeChangeset<CanvasFlowNode>) => {
      const mountedChanges = changes
        .toArray()
        .filter(
          (change) =>
            change.type === 'dimensions' ||
            change.type === 'position' ||
            change.type === 'select',
        );
      onNoteChanges(mountedChanges.filter((change) => isNoteFlowId(change.id)));
      onNodesChange(
        mountedChanges.filter((change) => !isNoteFlowId(change.id)),
      );
    },
    [onNoteChanges, onNodesChange],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChangeset<WorkflowFlowEdge>) => {
      const selections = changes.getByType('select');
      if (selections.length === 0) return;
      const selection = new Set(store.getState().selectedEdgeIds);
      for (const change of selections) {
        if (change.selected) selection.add(change.id);
        else selection.delete(change.id);
      }
      store.getState().selectEdges([...selection]);
    },
    [store],
  );

  const linkGestures = useLinkGestures({
    store,
    definitions,
    editable,
    onPortDrop,
  });

  const actions = useMemo(
    () => ({
      editable,
      insertIntoLink: onInsertIntoLink,
      removeEdge: onRemoveEdge,
      addToBody: onAddToBody,
      viewIssues: onViewIssues,
    }),
    [editable, onAddToBody, onInsertIntoLink, onRemoveEdge, onViewIssues],
  );

  function onDrop(event: DragEvent<HTMLDivElement>) {
    const identity = event.dataTransfer.getData(STEP_DRAG_TYPE);
    if (!editable || identity === '') return;
    event.preventDefault();
    onDropStep(
      identity,
      screenToFlowPosition({ x: event.clientX, y: event.clientY }),
    );
  }

  const onNodeClick: NodeMouseHandler<CanvasFlowNode> = (event, node) => {
    if (node.type === 'note' || node.data.proposed === true) return;
    if (
      event.target instanceof Element &&
      event.target.closest('button') !== null
    )
      return;
    const previous = lastTap.current;
    const now = event.timeStamp;
    lastTap.current = { id: node.id, at: now };
    if (previous?.id === node.id && now - previous.at < DOUBLE_TAP_MS) {
      lastTap.current = undefined;
      onOpenStep(node.id);
    }
  };
  return {
    onNodeClick,
    containerRef,
    editable,
    onDrop,
    actions,
    canvasNodes,
    projection,
    onCanvasNodesChange,
    onEdgesChange,
    linkGestures,
    children,
  } as const;
}
