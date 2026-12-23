import { inspectWorkflowFailureRoutes } from '@pertexo/workflow-model';
import { useNotifications } from '@/components/ui/use-notifications';
import type {
  NodeDefinitionCatalogItem,
  WorkflowGraphContract,
} from '@pertexo/contracts';
import { useReactFlow } from '@xyflow/react';
import type { RefObject } from 'react';
import {
  cardSize,
  shownLevel,
  STEP_CARD,
} from '../../model/graph/for-each-body-layout';
import type { EditorStore } from '../../model/state/workflow-editor.store';
import {
  addBodyStep,
  addDefinitionNode,
  addStepAfter,
  freePosition,
  positionAfter,
} from '../../model/graph/workflow-graph-commands';
import { loopOf, scopeOf, type ScopePath } from '../../model/graph/scopes';
import { insertStepIntoLink } from '../../model/graph/insert-step-into-link';
import { findDefinition } from '../../model/graph/adapter';
import { openOutputPort } from '../../model/quick-add';
import { shownPorts } from '../../model/step-card';
import { findDefinitionByIdentity } from '../../model/step-catalog';
import type { QuickAddTarget } from './use-quick';

type Position = Readonly<{ x: number; y: number }>;

/** Half a step card, so a placed step is centred where you look. */
const CARD_HALF = Object.freeze({
  x: STEP_CARD.width / 2,
  y: STEP_CARD.height / 2,
});

/**
 * Places new steps where people can see them: clicking an add-step item
 * follows the selected step, or with nothing selected the only step nothing
 * follows yet, to its right when their ports allow it, otherwise drops at the
 * visible centre. Dragging drops under the pointer, and quick add puts it
 * where it was asked for, already linked, inside a For each body when that's
 * where it was asked for.
 */
export function useStepPlacement({
  store,
  definitions,
  canvasRef,
  onPlaced,
}: Readonly<{
  store: EditorStore;
  definitions: readonly NodeDefinitionCatalogItem[];
  canvasRef: RefObject<HTMLDivElement | null>;
  onPlaced: (nodeId: string) => void;
}>) {
  const { screenToFlowPosition, getInternalNode } = useReactFlow();
  const notifications = useNotifications();

  function viewportCentre(): Position {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect === undefined || rect.width === 0 || rect.height === 0)
      return { x: 0, y: 0 };
    const point = screenToFlowPosition({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
    return { x: point.x - CARD_HALF.x, y: point.y - CARD_HALF.y };
  }

  function place(
    definition: NodeDefinitionCatalogItem,
    target: QuickAddTarget,
  ) {
    const state = store.getState();
    if (state.save.status === 'conflict') return;
    const { graph } = state;
    if (target.kind === 'insert') {
      const nodeId = crypto.randomUUID();
      const next = insertStepIntoLink({
        graph,
        edgeId: target.edgeId,
        definition,
        nodeId,
        nextEdgeId: crypto.randomUUID(),
      });
      if (next === null) {
        notifications.error({
          title: 'Cannot insert this step',
          description:
            'Choose a step that can connect to both ends of this link.',
        });
        return;
      }
      state.transact(next);
      onPlaced(nodeId);
      return;
    }
    const { from, loopId } = target;
    let scope: ScopePath = [];
    if (loopId !== undefined)
      scope = [...(scopeOf(graph, loopId) ?? []), loopId];
    else if (from !== undefined) scope = scopeOf(graph, from.nodeId) ?? [];
    const level = shownLevel(graph, scope) ?? { nodes: [], edges: [] };
    const at = freePosition(level, target.position);
    const ids = { nodeId: crypto.randomUUID(), edgeId: crypto.randomUUID() };
    let next;
    if (loopId !== undefined)
      next = addBodyStep({
        graph,
        loopId,
        definition,
        position: at,
        ids,
        from,
      });
    else if (from !== undefined)
      next = addStepAfter({ graph, definition, position: at, from, ids });
    else next = addDefinitionNode(graph, definition, at, ids.nodeId);
    if (next === null) return;
    const failureCheck = inspectWorkflowFailureRoutes(next);
    if (failureCheck.kind === 'invalid') {
      notifications.error({
        title: 'Cannot link this step',
        description: failureCheck.message,
      });
      return;
    }
    state.transact(next);
    onPlaced(ids.nodeId);
  }

  function addOnCanvas(
    definition: NodeDefinitionCatalogItem,
    position: Position,
  ) {
    place(definition, {
      kind: 'place',
      from: undefined,
      loopId: undefined,
      position,
    });
  }

  function followingTarget(
    definition: NodeDefinitionCatalogItem,
  ): QuickAddTarget | undefined {
    const { graph, selectedNodeId, selectedNodeIds } = store.getState();
    if (definition.ports.inputs.length === 0) return undefined;
    // Several selected steps name no single one to follow.
    const sourceId =
      selectedNodeIds.length > 1
        ? undefined
        : (selectedNodeId ?? looseEnd(graph, definitions));
    if (sourceId === undefined) return undefined;
    const scope = scopeOf(graph, sourceId);
    const level = scope === undefined ? undefined : shownLevel(graph, scope);
    const source = level?.nodes.find(({ id }) => id === sourceId);
    if (source === undefined || level === undefined || scope === undefined)
      return undefined;
    const port = openOutputPort(
      level,
      source.id,
      shownPorts(source, findDefinition(definitions, source), level, 'outputs'),
    );
    if (port === undefined) return undefined;
    return {
      kind: 'place',
      from: { nodeId: source.id, port },
      loopId: loopOf(scope),
      position: positionAfter(
        source,
        getInternalNode(source.id)?.measured.width ?? cardSize(source).width,
      ),
    };
  }

  return {
    addAtCentre: (definition: NodeDefinitionCatalogItem) => {
      const target = followingTarget(definition);
      if (target === undefined) addOnCanvas(definition, viewportCentre());
      else place(definition, target);
    },
    addAt: (identity: string, position: Position) => {
      const definition = findDefinitionByIdentity(definitions, identity);
      if (definition !== undefined)
        addOnCanvas(definition, {
          x: position.x - CARD_HALF.x,
          y: position.y - CARD_HALF.y,
        });
    },
    /** Adds a step where quick add asked for it, linked as asked. */
    addFromQuickAdd: place,
  } as const;
}

/** The one step nothing follows yet, when there is exactly one. */
function looseEnd(
  graph: WorkflowGraphContract,
  definitions: readonly NodeDefinitionCatalogItem[],
): string | undefined {
  const level = shownLevel(graph, []);
  const ends = level?.nodes.filter(
    (node) =>
      !level.edges.some((edge) => edge.source.nodeId === node.id) &&
      shownPorts(node, findDefinition(definitions, node), level, 'outputs')
        .length > 0,
  );
  return ends?.length === 1 ? ends[0]?.id : undefined;
}
