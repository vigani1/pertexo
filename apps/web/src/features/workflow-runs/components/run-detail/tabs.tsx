import { useHistoryPage } from '../../hooks/use-history-page';
import { HistoryPager } from './history-pager';
import type {
  WorkflowGraphContract,
  WorkflowRunEvent,
} from '@pertexo/contracts';
import { Suspense, useState } from 'react';
import { lazyPiece } from '@/components/patterns/app-update/lazy';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { RunTimelineModel } from '../../model/timeline/runs';
import { RunEventsView } from './events-view';
import { RunLoadingWave } from './timeline/loading-wave';
import type { RunDataScope } from './data/value';
import { RunOutputsView } from './outputs-view';
import { RunStepList } from './step-list';
import { RunTimeline } from './timeline/view';

type RunTab = 'thread' | 'graph' | 'events' | 'io';

// The map pulls in React Flow; load it only when someone opens the tab.
const RunGraphView = lazyPiece(() =>
  import('./graph-view').then((module) => module.RunGraphView),
);

const graphMessages = {
  loading: 'Loading the exact version this run used…',
  error:
    'The version this run used couldn’t be loaded. The timeline and events still show what happened.',
  forbidden: 'Your role can’t view workflows, so the map of steps is hidden.',
} as const;

function GraphPlaceholder({
  message,
  loading,
}: Readonly<{ message: string; loading: boolean }>) {
  const text = (
    <p className="relative max-w-sm text-sm text-muted-foreground">{message}</p>
  );
  return (
    <div className="weave relative grid h-72 place-items-center overflow-hidden rounded-xl border border-surface-ink/6 px-6 text-center">
      {loading ? (
        // Loading waits like a skeleton, so a quick load never flashes it.
        <div className="absolute inset-0 grid skeleton-wait place-items-center rounded-[inherit] px-6">
          <RunLoadingWave />
          {text}
        </div>
      ) : (
        text
      )}
    </div>
  );
}

/** Thread (default), Graph, Events and Input & output for one run. */
export function RunDetailTabs({
  scope,
  compact,
  thread,
  graphSource,
  eventStream,
  replay,
}: Readonly<{
  scope: RunDataScope;
  /** Phones read the thread as a list of steps. */
  compact: boolean;
  thread: Readonly<{
    view: RunTimelineModel;
    nowMs: number;
    active: boolean;
    selectedKey: string | undefined;
    onSelectStep: (key: string) => void;
  }>;
  graphSource: Readonly<{
    graph: WorkflowGraphContract | undefined;
    graphState: keyof typeof graphMessages;
  }>;
  eventStream: Readonly<{
    events: readonly WorkflowRunEvent[];
    truncatedCount: number;
    recoveryMessage: string | undefined;
    stepLabel: (event: WorkflowRunEvent) => string | undefined;
    runStartMs: number;
  }>;
  replay: Readonly<{ canReplay: boolean; onReplay: () => void }>;
}>) {
  const { view, nowMs, active, selectedKey, onSelectStep } = thread;

  const { graph, graphState } = graphSource;

  const { events, truncatedCount, recoveryMessage, stepLabel, runStartMs } =
    eventStream;

  const { canReplay, onReplay } = replay;

  const [tab, setTab] = useState<RunTab>('thread');
  const history = useHistoryPage(
    view.rows,
    selectedKey,
    view.rows.findIndex((row) => row.key === selectedKey),
  );
  const selectedNodeId = view.rows.find(
    (row) => row.key === selectedKey,
  )?.nodeId;
  return (
    <Tabs
      value={tab}
      onValueChange={(value: RunTab) => {
        setTab(value);
      }}
    >
      <TabsList className="max-sm:flex-wrap max-sm:gap-0.5 max-sm:*:px-2">
        <TabsTrigger value="thread">Timeline</TabsTrigger>
        <TabsTrigger value="graph">Diagram</TabsTrigger>
        <TabsTrigger value="events">
          Events
          <span className="font-mono text-caption leading-none text-subtle-foreground tabular-nums">
            {String(events.length + truncatedCount)}
          </span>
        </TabsTrigger>
        <TabsTrigger value="io">Input &amp; output</TabsTrigger>
      </TabsList>
      <TabsContent value="thread" className="pt-5">
        {compact ? (
          <RunStepList
            rows={history.items}
            active={active}
            nowMs={nowMs}
            selectedKey={selectedKey}
            onSelectStep={onSelectStep}
          />
        ) : (
          <RunTimeline
            view={{ ...view, rows: history.items }}
            nowMs={nowMs}
            active={active}
            selectedKey={selectedKey}
            onSelectStep={onSelectStep}
          />
        )}
        <HistoryPager label="Step history pages" {...history} />
      </TabsContent>
      <TabsContent value="graph" className="pt-5">
        {graph === undefined ? (
          <GraphPlaceholder
            message={graphMessages[graphState]}
            loading={graphState === 'loading'}
          />
        ) : (
          <Suspense
            fallback={
              <GraphPlaceholder message={graphMessages.loading} loading />
            }
          >
            <RunGraphView
              graph={graph}
              live={active}
              rows={view.rows}
              selectedNodeId={selectedNodeId}
              onSelectNode={(nodeId) => {
                const row = view.rows.find(
                  (candidate) => candidate.nodeId === nodeId,
                );
                if (row !== undefined) onSelectStep(row.key);
              }}
            />
          </Suspense>
        )}
      </TabsContent>
      <TabsContent value="events" className="pt-4">
        <RunEventsView
          events={events}
          truncatedCount={truncatedCount}
          runStartMs={runStartMs}
          stepLabel={stepLabel}
          recoveryMessage={recoveryMessage}
          onViewOutput={onSelectStep}
        />
      </TabsContent>
      <TabsContent value="io" className="pt-5">
        <RunOutputsView
          rows={view.rows}
          scope={scope}
          selectedKey={selectedKey}
          canReplay={canReplay}
          onReplay={onReplay}
          onSelectStep={onSelectStep}
        />
      </TabsContent>
    </Tabs>
  );
}
