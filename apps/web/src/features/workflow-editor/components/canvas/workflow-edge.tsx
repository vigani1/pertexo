import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeToolbar,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react';
import { PlusIcon, XIcon } from 'lucide-react';
import { use, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { TimedOutGlyph } from '@/components/patterns/dates/timed-out-glyph';
import { cn } from '@/lib/class-names';
import { FlowLinkPulse } from '@/components/patterns/flow-link';
import { runLinkStroke } from '@/components/patterns/flow-link-stroke';
import type { WorkflowFlowEdge } from '../../model/graph/adapter';
import { CanvasActionsContext } from '../../model/canvas/actions-context';

const HIDE_DELAY_MS = 160;
// Links run square with rounded corners, so branches read as lanes.
const CORNER_RADIUS = 14;
// The thread's own stroke outranks React Flow's focus style, so a link with
// keyboard focus looks selected here.
const FOCUSED_THREAD = String.raw`in-[.react-flow\_\_edge:focus-visible]:!stroke-[2.4]`;

/** Branch styling describes the wiring. The run trace describes what used it. */
export function WorkflowEdge({
  id,
  data,
  markerEnd,
  selected,
  sourcePosition,
  sourceX,
  sourceY,
  targetPosition,
  targetX,
  targetY,
}: EdgeProps<WorkflowFlowEdge>) {
  const { editable } = use(CanvasActionsContext);
  const [hovered, setHovered] = useState(false);
  const hideTimer = useRef<number | undefined>(undefined);
  const [path, labelX, labelY] = getSmoothStepPath({
    borderRadius: CORNER_RADIUS,
    sourcePosition,
    sourceX,
    sourceY,
    targetPosition,
    targetX,
    targetY,
  });
  useEffect(
    () => () => {
      window.clearTimeout(hideTimer.current);
    },
    [],
  );

  function show() {
    window.clearTimeout(hideTimer.current);
    setHovered(true);
  }
  function hideSoon() {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setHovered(false);
    }, HIDE_DELAY_MS);
  }

  const look = edgePresentation({ data, selected });
  const { failure, timedOut, execution, isSelected, proposed } = look;
  const showActions = editable && !proposed && (hovered || isSelected);
  const status =
    failure || timedOut || proposed ? (
      <EdgeStatusLabel
        failure={failure}
        timedOut={timedOut}
        proposed={proposed}
      />
    ) : null;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        {...(markerEnd === undefined ? {} : { markerEnd })}
        interactionWidth={18}
        className={edgeClassName(look, hovered)}
      />
      {proposed ? null : (
        <path
          d={path}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
          onMouseEnter={show}
          onMouseLeave={hideSoon}
        />
      )}
      {execution === 'live' ? <FlowLinkPulse path={path} /> : null}
      {status !== null && !showActions ? (
        <EdgeLabelRenderer>
          <span
            className="pointer-events-none absolute"
            style={{
              transform: `translate(-50%, -50%) translate(${String(labelX)}px, ${String(labelY - 14)}px)`,
            }}
          >
            {status}
          </span>
        </EdgeLabelRenderer>
      ) : null}
      {showActions ? (
        <EdgeActions
          id={id}
          x={labelX}
          y={labelY}
          data={data}
          status={status}
          onShow={show}
          onHide={hideSoon}
        />
      ) : null}
    </>
  );
}

function edgePresentation({
  data,
  selected,
}: Readonly<{
  data: WorkflowFlowEdge['data'];
  selected: EdgeProps<WorkflowFlowEdge>['selected'];
}>) {
  return {
    proposed: data?.proposed ?? false,
    failure: data?.failure ?? false,
    timedOut: data?.timedOut ?? false,
    execution: data?.proposed === true ? undefined : data?.execution,
    isSelected: selected ?? false,
  };
}

function edgeClassName(
  {
    execution,
    failure,
    timedOut,
    isSelected,
    proposed,
  }: ReturnType<typeof edgePresentation>,
  hovered: boolean,
) {
  const emphasized = hovered || isSelected;
  const ordinaryStroke = emphasized
    ? '!stroke-foreground/75'
    : '!stroke-graph-link';
  return cn(
    '!stroke-[1.6] transition-[stroke] duration-(--duration-quick) motion-reduce:transition-none',
    execution === undefined ? ordinaryStroke : runLinkStroke[execution],
    failure && '[stroke-dasharray:1_4_7_4]',
    timedOut && '[stroke-dasharray:6_4]',
    proposed && '!stroke-muted-foreground [stroke-dasharray:5_5]',
    isSelected && '!stroke-[2.4]',
    FOCUSED_THREAD,
  );
}

const branchLabels = {
  failure: { text: 'On failure', tone: 'text-destructive' },
  timeout: { text: 'Timed out', tone: 'text-warning' },
  ordinary: { text: 'Link', tone: 'text-muted-foreground' },
} as const;

function EdgeStatusLabel({
  failure,
  timedOut,
  proposed,
}: Readonly<{ failure: boolean; timedOut: boolean; proposed: boolean }>) {
  const ordinary = failure ? branchLabels.failure : branchLabels.ordinary;
  const label = timedOut ? branchLabels.timeout : ordinary;
  return (
    <span
      className={cn(
        'flex items-center gap-1 rounded bg-card/90 px-1.5 text-caption whitespace-nowrap',
        label.tone,
      )}
    >
      {timedOut ? <TimedOutGlyph className="size-3" /> : null}
      {proposed ? 'Proposed · ' : null}
      {label.text}
    </span>
  );
}

function EdgeActions({
  id,
  x,
  y,
  data,
  status,
  onShow,
  onHide,
}: Readonly<{
  id: string;
  x: number;
  y: number;
  data: WorkflowFlowEdge['data'];
  status: ReactNode;
  onShow: () => void;
  onHide: () => void;
}>) {
  const { insertIntoLink, removeEdge } = use(CanvasActionsContext);
  const link = `link from ${data?.sourceLabel ?? 'a step'} to ${data?.targetLabel ?? 'a step'}`;
  return (
    <EdgeToolbar
      edgeId={id}
      x={x}
      y={y}
      isVisible
      role="group"
      aria-label={`Actions for ${link}`}
      className="nodrag nopan lens flex items-center rounded-lg"
      onMouseEnter={onShow}
      onMouseLeave={onHide}
    >
      {status === null ? null : (
        <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 -translate-x-1/2">
          {status}
        </span>
      )}
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label={`Insert step into ${link}`}
        onClick={(event) => {
          insertIntoLink(id, event.currentTarget);
        }}
      >
        <PlusIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label={`Remove ${link}`}
        onClick={() => {
          removeEdge(id);
        }}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </EdgeToolbar>
  );
}
