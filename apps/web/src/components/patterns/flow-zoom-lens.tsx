import {
  MiniMap,
  Panel,
  useReactFlow,
  useViewportStore,
  type Node,
} from '@xyflow/react';
import type { ReactNode } from 'react';
import { MaximizeIcon, MinusIcon, PlusIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/class-names';
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

// Keep the run map's previous 0.12 proportional fit margin per viewport side.
export const FLOW_FIT_PADDING = '5.357142857142857%';

const MINIMAP_SIZE = Object.freeze({ width: 120, height: 60 });

/**
 * The one zoom lens for every graph: a small overview map (from `sm` up)
 * beside zoom in, zoom out and fit, bottom left. Each graph colours its own
 * steps and outlines the chosen one; colours come from tokens.
 */
export function FlowZoomLens<NodeType extends Node>({
  mapLabel,
  fitLabel,
  showMap,
  nodeColor,
  nodeStrokeColor,
  onFit,
  className,
  controlsClassName,
  fitClassName,
  children,
}: Readonly<{
  /** Names the overview map: "Workflow overview". */
  mapLabel: string;
  /** Names the fit button: "Fit workflow to screen". */
  fitLabel: string;
  showMap: boolean;
  nodeColor: (node: NodeType) => string;
  nodeStrokeColor: (node: NodeType) => string;
  /** Replaces the plain fit, e.g. with the editor's own framing. */
  onFit?: () => void;
  className?: string;
  /** Hides the zoom buttons where the graph has its own toolbar. */
  controlsClassName?: string;
  fitClassName?: string;
  /** Graph-specific actions beside the compact zoom controls. */
  children?: ReactNode;
}>) {
  const { fitView } = useReactFlow();
  const duration = useZoomDuration();
  return (
    <Panel
      position="bottom-left"
      className={cn(
        'lens !bottom-3 !left-3 !m-0 flex items-center gap-2 rounded-md p-1.5',
        className,
      )}
    >
      {showMap ? (
        <MiniMap<NodeType>
          pannable
          zoomable
          ariaLabel={mapLabel}
          // The map sizes its drawing from these numbers, not from classes.
          style={MINIMAP_SIZE}
          nodeBorderRadius={3}
          nodeColor={nodeColor}
          nodeStrokeColor={nodeStrokeColor}
          nodeStrokeWidth={14}
          // Pixels; React Flow scales it to the map (the CSS variable isn't).
          maskStrokeWidth={1}
          className="!static !m-0 !hidden overflow-hidden rounded-sm flow-minimap sm:!block"
        />
      ) : null}
      <div className={cn('flex flex-col gap-1', controlsClassName)}>
        <FlowZoomButton direction="in" size="icon-xs" />
        <FlowZoomButton direction="out" size="icon-xs" />
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          aria-label={fitLabel}
          className={fitClassName}
          onClick={() => {
            if (onFit === undefined)
              void fitView({ padding: FLOW_FIT_PADDING, duration });
            else onFit();
          }}
        >
          <MaximizeIcon />
        </Button>
        {children}
      </div>
    </Panel>
  );
}

function useZoomDuration() {
  return usePrefersReducedMotion() ? 0 : 200;
}

export function FlowZoomButton({
  direction,
  size,
}: Readonly<{ direction: 'in' | 'out'; size: 'icon-xs' | 'icon-sm' }>) {
  const { zoomIn, zoomOut } = useReactFlow();
  const duration = useZoomDuration();
  const increase = direction === 'in';
  return (
    <Button
      type="button"
      size={size}
      variant="ghost"
      aria-label={increase ? 'Zoom in' : 'Zoom out'}
      onClick={() => void (increase ? zoomIn : zoomOut)({ duration })}
    >
      {increase ? <PlusIcon /> : <MinusIcon />}
    </Button>
  );
}

export function FlowZoomReadout({
  className,
}: Readonly<{ className?: string }>) {
  const zoom = useViewportStore((state) => state.transform[2]);
  return (
    <output
      aria-label="Zoom"
      className={cn('font-mono text-caption text-subtle-foreground', className)}
    >
      {Math.round(zoom * 100)}%
    </output>
  );
}
