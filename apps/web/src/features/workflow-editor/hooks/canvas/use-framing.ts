import { useNodesInitialized, useReactFlow } from '@xyflow/react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type RefObject,
} from 'react';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';
import {
  CANVAS_COVER_ATTRIBUTE,
  CANVAS_MIN_ZOOM,
  cleanEdgeZoom,
  EDGE_STEP_MIN_ZOOM,
  framedViewport,
  inset,
  READABLE_ZOOM,
  revealedViewport,
  uncoveredArea,
  type Box,
} from '../../model/canvas/framing';
import { useEditorStore } from '../../model/state/context';
import type {
  WorkflowFlowEdge,
  WorkflowFlowNode,
} from '../../model/graph/adapter';

const FIT_PADDING = 24;
const REVEAL_MARGIN = 24;

/**
 * Frames the workflow between the editor's lenses: it opens fitted into
 * the area no lens covers. A narrow phone starts from the left at a readable
 * zoom. Fit shows every step, and a newly selected step that the
 * inspector or another lens would hide is panned into view. Moves are
 * straight pans: the default "fly" zooms out and back in on the way, which
 * makes the steps look like they grow and shrink.
 */
export function useCanvasFraming(
  containerRef: RefObject<HTMLElement | null>,
  proposalOpen: boolean,
) {
  const flow = useReactFlow<WorkflowFlowNode, WorkflowFlowEdge>();
  const reducedMotion = usePrefersReducedMotion();
  const nodesInitialized = useNodesInitialized();
  const selectedNodeId = useEditorStore((state) => state.selectedNodeId);
  const framed = useRef(false);
  const pressed = useRef(false);

  const visibleArea = useCallback(
    () => readCanvasArea(containerRef.current),
    [containerRef],
  );

  // Phone opening prioritizes legible cards. Fit and wider opening can zoom
  // further out to show the whole graph.
  const fit = useCallback(
    ({
      animate,
      readable = false,
    }: Readonly<{ animate: boolean; readable?: boolean | undefined }>) => {
      const area = visibleArea();
      const nodes = flow
        .getNodes()
        .filter((node) => node.parentId === undefined);
      if (area === undefined || nodes.length === 0) return;
      const bounds = flow.getNodesBounds(nodes);
      const frame = inset(area, FIT_PADDING);
      const compact = (containerRef.current?.clientWidth ?? 0) < 640;
      let viewport = framedViewport(bounds, frame, {
        minZoom: readable && compact ? READABLE_ZOOM : CANVAS_MIN_ZOOM,
        maxZoom: 1,
      });
      // Too wide to open whole: end the view between steps, not through one.
      if (readable && compact && bounds.width * viewport.zoom > frame.width) {
        const zoom = cleanEdgeZoom({
          steps: nodes.map((node) => flow.getNodesBounds([node])),
          startX: bounds.x,
          areaWidth: frame.width,
          zoom: viewport.zoom,
          limits: { minZoom: EDGE_STEP_MIN_ZOOM, maxZoom: 1 },
        });
        viewport = framedViewport(bounds, frame, {
          minZoom: zoom,
          maxZoom: zoom,
        });
      }
      void flow.setViewport(viewport, {
        duration: animate && !reducedMotion ? 200 : 0,
        interpolate: 'linear',
      });
    },
    [containerRef, flow, reducedMotion, visibleArea],
  );

  // Once, as soon as the steps have sizes; before paint, so the first
  // frame is already framed.
  useLayoutEffect(() => {
    if (!nodesInitialized || framed.current) return;
    framed.current = true;
    fit({ animate: false, readable: true });
  }, [fit, nodesInitialized]);

  const reveal = useCallback(
    (id: string) => {
      const node = flow.getInternalNode(id);
      const area = visibleArea();
      const width = node?.measured.width;
      const height = node?.measured.height;
      const missingFrameGeometry =
        node === undefined ||
        area === undefined ||
        width === undefined ||
        height === undefined;
      if (missingFrameGeometry) return;
      const next = revealedViewport(
        { ...node.internals.positionAbsolute, width, height },
        inset(area, REVEAL_MARGIN),
        flow.getViewport(),
      );
      if (next !== undefined)
        void flow.setViewport(next, {
          duration: reducedMotion ? 0 : 250,
          interpolate: 'linear',
        });
    },
    [flow, reducedMotion, visibleArea],
  );

  useRevealProposal({ flow, nodesInitialized, proposalOpen, reveal });

  useRevealSelection({
    containerRef,
    flow,
    nodesInitialized,
    selectedNodeId,
    reveal,
    pressed,
  });

  useRevealOnResize(
    containerRef,
    nodesInitialized ? selectedNodeId : null,
    reveal,
    pressed,
  );

  return {
    fitCanvas: () => {
      fit({ animate: true });
    },
    focusStep: (id: string) => {
      focusCanvasStep(flow, id, visibleArea(), reducedMotion);
    },
  };
}

function useRevealSelection({
  containerRef,
  flow,
  nodesInitialized,
  selectedNodeId,
  reveal,
  pressed,
}: Readonly<{
  containerRef: RefObject<HTMLElement | null>;
  flow: ReturnType<typeof useReactFlow<WorkflowFlowNode, WorkflowFlowEdge>>;
  nodesInitialized: boolean;
  selectedNodeId: string | null;
  reveal: (id: string) => void;
  pressed: RefObject<boolean>;
}>) {
  // The step selected while the pointer is down, and where it was then.
  const held =
    useRef<Readonly<{ id: string; x: number; y: number }>>(undefined);

  // Grabbing a step selects it, but the canvas mustn't move under the
  // pointer: the reveal waits for the release, and a step that was dragged
  // stays where it was put.
  useEffect(() => {
    const container = containerRef.current;
    if (container === null) return;
    const press = () => {
      pressed.current = true;
    };
    const release = () => {
      pressed.current = false;
      const grabbed = held.current;
      held.current = undefined;
      if (grabbed === undefined) return;
      const at = flow.getInternalNode(grabbed.id)?.internals.positionAbsolute;
      if (at?.x === grabbed.x && at.y === grabbed.y) reveal(grabbed.id);
    };
    container.addEventListener('pointerdown', press, true);
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
    return () => {
      container.removeEventListener('pointerdown', press, true);
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
    };
  }, [containerRef, flow, pressed, reveal]);

  // A step added and selected in one move has no size on its first render,
  // so this runs again once it's measured.
  useEffect(() => {
    if (selectedNodeId === null || !nodesInitialized) return;
    if (!pressed.current) {
      reveal(selectedNodeId);
      return;
    }
    const at = flow.getInternalNode(selectedNodeId)?.internals.positionAbsolute;
    held.current =
      at === undefined ? undefined : { id: selectedNodeId, x: at.x, y: at.y };
  }, [flow, nodesInitialized, pressed, reveal, selectedNodeId]);
}

function focusCanvasStep(
  flow: ReturnType<typeof useReactFlow<WorkflowFlowNode, WorkflowFlowEdge>>,
  id: string,
  area: Box | undefined,
  reducedMotion: boolean,
) {
  const node = flow.getNode(id);
  if (node === undefined || area === undefined) return;
  const bounds = flow.getNodesBounds([node]);
  const viewport = framedViewport(bounds, inset(area, REVEAL_MARGIN), {
    minZoom: READABLE_ZOOM,
    maxZoom: 1,
  });
  void flow.setViewport(viewport, {
    duration: reducedMotion ? 0 : 250,
    interpolate: 'linear',
  });
}

function useRevealProposal({
  flow,
  nodesInitialized,
  proposalOpen,
  reveal,
}: Readonly<{
  flow: ReturnType<typeof useReactFlow<WorkflowFlowNode, WorkflowFlowEdge>>;
  nodesInitialized: boolean;
  proposalOpen: boolean;
  reveal: (id: string) => void;
}>) {
  const shownProposal = useRef(false);
  useLayoutEffect(() => {
    if (!proposalOpen) {
      shownProposal.current = false;
      return;
    }
    if (!nodesInitialized || shownProposal.current) return;
    const proposed = flow
      .getNodes()
      .find((node) => node.data.proposed === true);
    if (proposed === undefined) return;
    shownProposal.current = true;
    reveal(proposed.id);
  }, [flow, nodesInitialized, proposalOpen, reveal]);
}

/** The visible canvas in flow viewport coordinates, with its screen origin. */
export function readCanvasArea(container: HTMLElement | null) {
  if (container === null) return undefined;
  const canvas = container.getBoundingClientRect();
  if (canvas.width === 0 || canvas.height === 0) return undefined;
  const covers = [...document.querySelectorAll(`[${CANVAS_COVER_ATTRIBUTE}]`)]
    .filter(isCanvasCover)
    .map((element) => element.getBoundingClientRect());
  return {
    ...uncoveredArea(canvas, covers),
    screenOrigin: { x: canvas.left, y: canvas.top },
  };
}

function isCanvasCover(element: Element): boolean {
  const style = getComputedStyle(element);
  return (
    style.visibility === 'visible' &&
    style.getPropertyValue('--canvas-cover') !== 'none'
  );
}

function useRevealOnResize(
  containerRef: RefObject<HTMLElement | null>,
  selectedNodeId: string | null,
  reveal: (id: string) => void,
  pressed: RefObject<boolean>,
) {
  useEffect(() => {
    if (selectedNodeId === null) return;
    let frame = 0;
    const container = containerRef.current;
    const observer = new ResizeObserver((entries) => {
      if (
        !entries.some(
          ({ target }) => target === container || isCanvasCover(target),
        )
      )
        return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!pressed.current) reveal(selectedNodeId);
      });
    });
    if (container !== null) observer.observe(container);
    document
      .querySelectorAll(`[${CANVAS_COVER_ATTRIBUTE}]`)
      .forEach((element) => {
        observer.observe(element);
      });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [containerRef, pressed, reveal, selectedNodeId]);
}
