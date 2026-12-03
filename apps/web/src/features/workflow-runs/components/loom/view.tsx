import { useMediaQuery } from '@/lib/hooks/use-media-query';
import { StatusMark } from '@/components/patterns/status/status-mark';
import type { WorkflowRunReadSummary } from '@pertexo/contracts';
import { useEffect, useMemo, useRef } from 'react';
import { CORE_IDLE_ENERGY, CoreOrb } from '@/components/patterns/core/orb';
import { useCanvasRenderer } from '@/lib/hooks/use-canvas-renderer';
import {
  LOOM_TALL_HEIGHT,
  loomHeight,
  shapeLoom,
  type LoomModel,
} from '../../model/loom/model';
import { CLOCK_TICK, useNow } from '@/lib/hooks/use-now';
import { LoomRunList } from './run-list';
import { LoomThreadLinks } from './thread-links';
import { LoomRenderer } from '../../model/loom/renderer';
import { pluralWord } from '@/lib/format/count';
import { FORMAT_LOCALE } from '@/lib/format/locale';

function coreEnergy(liveCount: number): number {
  // Each live run quickens the Core, up to six.
  return liveCount === 0
    ? CORE_IDLE_ENERGY
    : 0.6 + Math.min(liveCount, 6) * 0.15;
}

/**
 * The Loom: one lane per workflow, runs drawn from start to end, running
 * threads growing into the Core at "now". Native links over each thread
 * provide pointer and keyboard navigation; the list offers a text view.
 */
export function RunLoom({
  runs,
  windowMs,
  windowLabel,
  workspaceId,
  laneTotals,
  currentRunning,
  currentWaiting,
}: Readonly<{
  runs: readonly WorkflowRunReadSummary[];
  windowMs: number;
  /** "the last hour", used in the accessible summary and empty state. */
  windowLabel: string;
  workspaceId: string;
  /** Exact runs per workflow in the window, when the statistics read has them. */
  currentRunning?: number | undefined;
  currentWaiting?: number | undefined;
  laneTotals?: ReadonlyMap<string, number> | undefined;
}>) {
  const nowMs = useNow({ intervalMs: CLOCK_TICK.chart, enabled: true });
  const model = useMemo(
    () =>
      shapeLoom(runs, {
        windowMs,
        nowMs,
        ...(laneTotals === undefined ? {} : { laneTotals }),
      }),
    [runs, windowMs, nowMs, laneTotals],
  );

  const summary = `Timeline of ${String(model.runCount)} ${pluralWord(
    model.runCount,
    'run',
  )} across ${String(model.lanes.length)} ${pluralWord(
    model.lanes.length,
    'workflow',
  )} over ${windowLabel}.`;

  const running = currentRunning ?? model.liveCount;
  const waiting =
    currentWaiting ??
    model.lanes.some((lane) =>
      lane.runs.some((run) => run.tone === 'waiting' && run.endMs === null),
    );
  const restingState = waiting ? 'waiting' : 'idle';
  const coarse = useMediaQuery('(pointer: coarse)');
  const height = loomHeight(model.lanes.length, coarse);
  return (
    <div className="flex flex-col gap-3">
      <div
        className="@container relative overflow-hidden transition-[height] duration-300 ease-out motion-reduce:transition-none"
        style={{ height }}
      >
        <LoomCanvas model={model} label={summary} nowMs={nowMs} />
        <LoomThreadLinks
          model={model}
          workspaceId={workspaceId}
          height={height}
          nowMs={nowMs}
        />
        <div className="pointer-events-none absolute top-[28px] right-0 bottom-[30px] flex w-[56px] items-center justify-center @min-[640px]:top-[18px] @min-[640px]:w-[190px]">
          <CoreOrb
            state={running > 0 ? 'live' : restingState}
            energy={coreEnergy(running)}
            className={
              height >= LOOM_TALL_HEIGHT
                ? 'size-12 @min-[640px]:size-36'
                : 'size-12 @min-[640px]:size-28'
            }
          />
          <p className="absolute inset-x-0 bottom-0 flex flex-wrap justify-center gap-x-2 gap-y-0.5 @max-[639px]:hidden">
            <StatusMark
              tone="live"
              typography="metadata"
              still={running === 0}
              className="gap-1"
            >
              {running.toLocaleString(FORMAT_LOCALE)} running
            </StatusMark>
            {currentWaiting === undefined ? null : (
              <StatusMark
                tone="waiting"
                typography="metadata"
                className="gap-1"
              >
                {currentWaiting.toLocaleString(FORMAT_LOCALE)} waiting
              </StatusMark>
            )}
          </p>
        </div>
        {model.runCount === 0 ? (
          <p className="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-sm text-subtle-foreground @min-[640px]:right-[190px]">
            No runs in {windowLabel}.
          </p>
        ) : null}
      </div>
      <LoomRunList
        model={model}
        workspaceId={workspaceId}
        windowLabel={windowLabel}
      />
    </div>
  );
}

function LoomCanvas({
  model,
  label,
  nowMs,
}: Readonly<{ model: LoomModel; label: string; nowMs: number }>) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Without live runs the threads only drift with the clock, which the
  // model's own 15-second refresh redraws.
  const { renderer: rendererRef, refresh } = useCanvasRenderer({
    canvasRef,
    createRenderer: (canvas) => new LoomRenderer(canvas, model, nowMs),
    animate: model.liveCount > 0,
  });

  useEffect(() => {
    rendererRef.current?.setModel(model, nowMs);
    refresh();
  }, [rendererRef, refresh, model, nowMs]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      data-slot="run-loom"
      className="absolute inset-0 size-full"
    />
  );
}
